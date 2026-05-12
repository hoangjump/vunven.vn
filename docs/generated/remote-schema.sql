--
-- PostgreSQL database dump
--

\restrict FBn66e0gS6LROB3ihrcPW2udMdq5ObIb9btvKchLR7uZ92u4uXvaalFEpTDLVRD

-- Dumped from database version 15.17
-- Dumped by pg_dump version 18.3

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- Name: calculate_weighted_cashback_percent(numeric, numeric, numeric, numeric, numeric); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.calculate_weighted_cashback_percent(p_min_percent numeric, p_max_percent numeric, p_weight_low numeric, p_weight_high numeric, p_weight_factor numeric) RETURNS numeric
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_random DECIMAL;
    v_result DECIMAL;
BEGIN
    v_random := random();
    
    -- weight_factor probability: use weighted range
    -- (1 - weight_factor) probability: use full range
    IF v_random < p_weight_factor THEN
        -- Weighted range (more likely)
        v_result := p_weight_low + (random() * (p_weight_high - p_weight_low));
    ELSE
        -- Full range (less likely, but can get higher values)
        v_result := p_min_percent + (random() * (p_max_percent - p_min_percent));
    END IF;
    
    RETURN ROUND(v_result, 2);
END;
$$;


--
-- Name: check_fingerprint_fraud(integer, character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.check_fingerprint_fraud(p_share_deal_id integer, p_click_fingerprint character varying) RETURNS TABLE(is_fraud boolean, fraud_score integer, fraud_reason text)
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_sharer_fingerprint VARCHAR(50);
    v_score INT := 0;
    v_reason TEXT := '';
BEGIN
    -- Get sharer's fingerprint
    SELECT sharer_fingerprint INTO v_sharer_fingerprint
    FROM share_deals
    WHERE id = p_share_deal_id;
    
    -- If both fingerprints exist and match exactly
    IF v_sharer_fingerprint IS NOT NULL 
       AND p_click_fingerprint IS NOT NULL 
       AND v_sharer_fingerprint = p_click_fingerprint THEN
        v_score := 100;
        v_reason := 'SAME_FINGERPRINT: Exact match between sharer and buyer device';
        RETURN QUERY SELECT TRUE, v_score, v_reason;
        RETURN;
    END IF;
    
    -- Check if fingerprint matches first 2 parts (partial match = same device family)
    IF v_sharer_fingerprint IS NOT NULL 
       AND p_click_fingerprint IS NOT NULL 
       AND split_part(v_sharer_fingerprint, '-', 1) = split_part(p_click_fingerprint, '-', 1)
       AND split_part(v_sharer_fingerprint, '-', 2) = split_part(p_click_fingerprint, '-', 2) THEN
        v_score := 70;
        v_reason := 'SIMILAR_FINGERPRINT: Partial match - possibly same device with minor changes';
        RETURN QUERY SELECT TRUE, v_score, v_reason;
        RETURN;
    END IF;
    
    -- No fraud detected
    RETURN QUERY SELECT FALSE, 0, ''::TEXT;
END;
$$;


--
-- Name: create_security_alert(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.create_security_alert() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Only create alerts for high or critical severity
    IF NEW.severity IN ('high', 'critical') AND (TG_OP = 'INSERT' OR NEW.severity != OLD.severity) THEN
        INSERT INTO security_alerts (
            alert_type,
            severity,
            title,
            description,
            metadata
        ) VALUES (
            NEW.event_type,
            NEW.severity,
            CASE NEW.severity
                WHEN 'high' THEN 'Security Alert: ' || NEW.event_type
                WHEN 'critical' THEN 'CRITICAL: ' || NEW.event_type
            END,
            COALESCE(NEW.details::text, '{}'),
            jsonb_build_object(
                'event_id', NEW.id,
                'ip_address', NEW.ip_address,
                'user_id', NEW.user_id
            )
        );
    END IF;

    RETURN NEW;
END;
$$;


--
-- Name: ensure_single_default_bank_account(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ensure_single_default_bank_account() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NEW.is_default = TRUE THEN
        UPDATE bank_accounts 
        SET is_default = FALSE 
        WHERE user_id = NEW.user_id 
        AND bank_account_id != NEW.bank_account_id;
    END IF;
    RETURN NEW;
END;
$$;


--
-- Name: find_share_deal_buyer(integer, timestamp without time zone, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.find_share_deal_buyer(p_short_url_id integer, p_order_time timestamp without time zone, p_time_window_hours integer DEFAULT 24) RETURNS TABLE(user_id integer, referral_code character varying, click_time timestamp without time zone, click_ip character varying, click_fingerprint character varying, confidence integer)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ucl.clicker_user_id,
        u.referral_code,
        ucl.clicked_at,
        ucl.ip_address,
        ucl.device_fingerprint,
        -- Confidence based on time difference
        CASE 
            WHEN ucl.clicked_at > p_order_time - INTERVAL '5 minutes' 
                 AND ucl.clicked_at < p_order_time THEN 100  -- Very likely
            WHEN ucl.clicked_at > p_order_time - INTERVAL '1 hour' 
                 AND ucl.clicked_at < p_order_time THEN 80   -- Likely
            WHEN ucl.clicked_at > p_order_time - INTERVAL '24 hours' 
                 AND ucl.clicked_at < p_order_time THEN 50   -- Possible
            ELSE 20  -- Unlikely
        END::INT as confidence
    FROM url_click_logs ucl
    JOIN users u ON u.user_id = ucl.clicker_user_id
    WHERE ucl.url_id = p_short_url_id
      AND ucl.clicker_user_id IS NOT NULL
      AND ucl.clicked_at > p_order_time - (p_time_window_hours || ' hours')::INTERVAL
      AND ucl.clicked_at < p_order_time + INTERVAL '5 minutes'  -- Allow small delay
    ORDER BY ABS(EXTRACT(EPOCH FROM (ucl.clicked_at - p_order_time)))
    LIMIT 5;
END;
$$;


--
-- Name: FUNCTION find_share_deal_buyer(p_short_url_id integer, p_order_time timestamp without time zone, p_time_window_hours integer); Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON FUNCTION public.find_share_deal_buyer(p_short_url_id integer, p_order_time timestamp without time zone, p_time_window_hours integer) IS 'Find the most likely buyer for a Share Deal order based on click timing.
 Returns top 5 candidates with confidence scores.
 p_short_url_id: The shortened URL ID of the share deal
 p_order_time: When the order was placed
 p_time_window_hours: How far back to look for clicks (default 24h)';


--
-- Name: get_user_rank(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_user_rank(p_total_orders integer) RETURNS character varying
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_rank_code VARCHAR;
BEGIN
    SELECT rank_code INTO v_rank_code
    FROM user_ranks
    WHERE min_orders <= p_total_orders AND is_active = TRUE
    ORDER BY min_orders DESC
    LIMIT 1;
    
    RETURN COALESCE(v_rank_code, 'trainee');
END;
$$;


--
-- Name: is_ip_blocked(character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_ip_blocked(p_ip_address character varying) RETURNS boolean
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_is_blocked BOOLEAN := FALSE;
    v_expires_at TIMESTAMP;
BEGIN
    -- Check exact match
    SELECT is_active, expires_at INTO v_is_blocked, v_expires_at
    FROM ip_blacklist
    WHERE ip_address = p_ip_address
    LIMIT 1;

    -- If no exact match, check CIDR ranges
    IF NOT FOUND THEN
        SELECT is_active, expires_at INTO v_is_blocked, v_expires_at
        FROM ip_blacklist
        WHERE p_ip_address <<= cidr AND is_active = TRUE
          AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)
        LIMIT 1;
    END IF;

    -- Check if block is expired
    IF v_is_blocked AND v_expires_at IS NOT NULL AND v_expires_at <= CURRENT_TIMESTAMP THEN
        RETURN FALSE;
    END IF;

    RETURN v_is_blocked;
END;
$$;


--
-- Name: is_ip_whitelisted(character varying); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_ip_whitelisted(p_ip_address character varying) RETURNS boolean
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_is_whitelisted BOOLEAN := FALSE;
BEGIN
    -- Check exact match
    SELECT is_active INTO v_is_whitelisted
    FROM ip_whitelist
    WHERE ip_address = p_ip_address AND is_active = TRUE
    LIMIT 1;

    -- If no exact match, check CIDR ranges
    IF NOT FOUND THEN
        SELECT is_active INTO v_is_whitelisted
        FROM ip_whitelist
        WHERE p_ip_address <<= cidr AND is_active = TRUE
        LIMIT 1;
    END IF;

    RETURN v_is_whitelisted;
END;
$$;


--
-- Name: migrate_balance_to_coins(numeric); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.migrate_balance_to_coins(p_cashback_rate numeric DEFAULT 21.74) RETURNS TABLE(user_id integer, old_balance numeric, new_coins bigint)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    UPDATE users u
    SET coin_balance = FLOOR(balance / p_cashback_rate)
    WHERE balance > 0
    RETURNING u.user_id, u.balance, u.coin_balance;
END;
$$;


--
-- Name: trigger_update_user_rank(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.trigger_update_user_rank() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Only trigger on status change to confirmed/approved/paid
    IF NEW.status IN ('confirmed', 'approved', 'paid') AND 
       (OLD.status IS NULL OR OLD.status NOT IN ('confirmed', 'approved', 'paid')) THEN
        PERFORM update_user_rank(NEW.user_id);
    END IF;
    RETURN NEW;
END;
$$;


--
-- Name: update_click_count(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_click_count() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    UPDATE shortened_urls 
    SET click_count = click_count + 1, 
        updated_at = NOW()
    WHERE url_id = NEW.url_id;
    RETURN NEW;
END;
$$;


--
-- Name: update_cms_timestamp(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_cms_timestamp() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;


--
-- Name: update_coin_balance(integer, bigint, character varying, numeric, numeric, character varying, character varying, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_coin_balance(p_user_id integer, p_amount bigint, p_type character varying, p_rate numeric, p_vnd_equivalent numeric, p_reference_type character varying DEFAULT NULL::character varying, p_reference_id character varying DEFAULT NULL::character varying, p_description text DEFAULT NULL::text) RETURNS TABLE(new_balance bigint, transaction_id integer)
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_current_balance BIGINT;
    v_new_balance BIGINT;
    v_transaction_id INT;
BEGIN
    -- Lock user row
    SELECT coin_balance INTO v_current_balance 
    FROM users 
    WHERE user_id = p_user_id 
    FOR UPDATE;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User not found: %', p_user_id;
    END IF;
    
    -- Calculate new balance
    v_new_balance := v_current_balance + p_amount;
    
    -- Check if balance goes negative
    IF v_new_balance < 0 THEN
        RAISE EXCEPTION 'Insufficient coin balance. Current: %, Requested: %', v_current_balance, ABS(p_amount);
    END IF;
    
    -- Update user balance
    UPDATE users SET coin_balance = v_new_balance WHERE user_id = p_user_id;
    
    -- Insert transaction record
    INSERT INTO coin_transactions (
        user_id, amount, balance_after, type, rate_applied, 
        vnd_equivalent, reference_type, reference_id, description
    ) VALUES (
        p_user_id, p_amount, v_new_balance, p_type, p_rate,
        p_vnd_equivalent, p_reference_type, p_reference_id, p_description
    ) RETURNING id INTO v_transaction_id;
    
    RETURN QUERY SELECT v_new_balance, v_transaction_id;
END;
$$;


--
-- Name: update_media_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_media_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;


--
-- Name: update_rank_configs_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_rank_configs_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


--
-- Name: update_share_deal_stats(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_share_deal_stats() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved') THEN
        UPDATE share_deals 
        SET 
            conversion_count = conversion_count + 1,
            total_bonus_vnd = total_bonus_vnd + COALESCE(NEW.sharer_bonus_vnd, 0),
            total_bonus_xu = total_bonus_xu + COALESCE(NEW.sharer_bonus_xu, 0),
            updated_at = NOW()
        WHERE id = NEW.share_deal_id;
    END IF;
    RETURN NEW;
END;
$$;


--
-- Name: update_share_deals_timestamp(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_share_deals_timestamp() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


--
-- Name: update_user_rank(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_user_rank(p_user_id integer) RETURNS character varying
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_total_orders INT;
    v_new_rank VARCHAR;
    v_old_rank VARCHAR;
BEGIN
    -- Get current rank
    SELECT rank_code INTO v_old_rank FROM users WHERE user_id = p_user_id;
    
    -- Count confirmed/approved/paid orders
    SELECT COUNT(*) INTO v_total_orders
    FROM cashback_transactions
    WHERE user_id = p_user_id 
    AND status IN ('confirmed', 'approved', 'paid');
    
    -- Get new rank based on orders
    v_new_rank := get_user_rank(v_total_orders);
    
    -- Update user if rank changed
    IF v_new_rank != COALESCE(v_old_rank, 'trainee') THEN
        UPDATE users 
        SET rank_code = v_new_rank, 
            total_orders = v_total_orders,
            rank_updated_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = p_user_id;
    ELSE
        -- Just update order count
        UPDATE users 
        SET total_orders = v_total_orders,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = p_user_id;
    END IF;
    
    RETURN v_new_rank;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: accesstrade_campaign_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.accesstrade_campaign_links (
    id integer NOT NULL,
    slug character varying(100) NOT NULL,
    name character varying(255) NOT NULL,
    campaign_id character varying(100) NOT NULL,
    target_url text NOT NULL,
    fallback_url text,
    cover_image_url text NOT NULL,
    cashback_label character varying(100) NOT NULL,
    utm_campaign character varying(100),
    utm_content character varying(100),
    sort_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    show_on_web_homepage boolean DEFAULT false NOT NULL,
    show_on_ios_dashboard boolean DEFAULT false NOT NULL,
    show_on_ios_page boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    category_slug character varying(100) DEFAULT 'uncategorized'::character varying NOT NULL,
    category_name character varying(255) DEFAULT 'Khac'::character varying NOT NULL,
    category_emoji character varying(50),
    category_sort_order integer DEFAULT 999 NOT NULL
);


--
-- Name: TABLE accesstrade_campaign_links; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.accesstrade_campaign_links IS 'Catalog of AccessTrade campaign links for web and iOS surfaces';


--
-- Name: accesstrade_campaign_links_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.accesstrade_campaign_links_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: accesstrade_campaign_links_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.accesstrade_campaign_links_id_seq OWNED BY public.accesstrade_campaign_links.id;


--
-- Name: accesstrade_configs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.accesstrade_configs (
    id integer NOT NULL,
    region character varying(50) NOT NULL,
    "displayName" character varying(100) NOT NULL,
    "accessKey" character varying(255),
    "secretKey" character varying(255),
    "publisherId" character varying(100),
    "websiteId" character varying(100),
    "subId1Label" character varying(100),
    "subId2Label" character varying(100),
    "subId3Label" character varying(100),
    "defaultCommissionRate" numeric(5,2) DEFAULT 0,
    "merchantRates" jsonb,
    "apiBaseUrl" character varying(255) DEFAULT 'https://api.accesstrade.vn'::character varying,
    "dashboardUrl" character varying(255) DEFAULT 'https://pub.accesstrade.vn'::character varying,
    "autoSyncEnabled" boolean DEFAULT false,
    "syncIntervalMinutes" integer DEFAULT 60,
    "lastSyncAt" timestamp without time zone,
    "lastSyncStatus" character varying(50),
    "lastSyncError" text,
    "lastSyncCount" integer DEFAULT 0,
    "isActive" boolean DEFAULT true,
    "verificationStatus" character varying(50) DEFAULT 'pending'::character varying,
    "verifiedAt" timestamp without time zone,
    "createdAt" timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    "cashbackMinPercentage" numeric(5,2) DEFAULT 40,
    "cashbackMaxPercentage" numeric(5,2) DEFAULT 70,
    "cashbackWeightFactor" numeric(3,2) DEFAULT 0.70
);


--
-- Name: TABLE accesstrade_configs; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.accesstrade_configs IS 'AccessTrade affiliate platform configurations';


--
-- Name: accesstrade_configs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.accesstrade_configs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: accesstrade_configs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.accesstrade_configs_id_seq OWNED BY public.accesstrade_configs.id;


--
-- Name: accesstrade_conversions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.accesstrade_conversions (
    id integer NOT NULL,
    user_id integer,
    region character varying(50) NOT NULL,
    conversion_id character varying(255) NOT NULL,
    merchant_id character varying(255),
    merchant_name character varying(255),
    transaction_id character varying(255),
    sale_amount numeric(15,2) DEFAULT 0,
    commission_rate numeric(5,2) DEFAULT 0,
    commission numeric(15,2) DEFAULT 0,
    cashback_amount numeric(15,2) DEFAULT 0,
    accesstrade_status character varying(50) DEFAULT 'pending'::character varying,
    status character varying(50) DEFAULT 'pending'::character varying,
    conversion_time timestamp without time zone,
    approved_at timestamp without time zone,
    rejected_time timestamp without time zone,
    click_id character varying(255),
    sub_id1 character varying(255),
    sub_id2 character varying(255),
    sub_id3 character varying(255),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    coins_credited boolean DEFAULT false,
    coins_credited_at timestamp without time zone,
    click_time timestamp without time zone,
    paid_at timestamp without time zone,
    cashback_rate numeric(5,2) DEFAULT 0,
    campaign_id character varying(100),
    campaign_name character varying(255),
    product_name character varying(500),
    product_category character varying(100),
    quantity integer DEFAULT 1,
    currency character varying(10) DEFAULT 'VND'::character varying,
    cashback_transaction_id integer,
    is_processed boolean DEFAULT false,
    estimated_approve_date timestamp without time zone
);


--
-- Name: TABLE accesstrade_conversions; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.accesstrade_conversions IS 'Conversions tracked from AccessTrade affiliate';


--
-- Name: COLUMN accesstrade_conversions.coins_credited; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.accesstrade_conversions.coins_credited IS 'Whether coins have been credited for this conversion';


--
-- Name: COLUMN accesstrade_conversions.coins_credited_at; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.accesstrade_conversions.coins_credited_at IS 'Timestamp when coins were credited';


--
-- Name: accesstrade_conversions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.accesstrade_conversions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: accesstrade_conversions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.accesstrade_conversions_id_seq OWNED BY public.accesstrade_conversions.id;


--
-- Name: addon_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.addon_messages (
    id integer NOT NULL,
    source character varying(50) DEFAULT 'telegram-monitor'::character varying NOT NULL,
    channel_username character varying(100) NOT NULL,
    message_id integer NOT NULL,
    text text,
    processed_text text,
    links jsonb DEFAULT '[]'::jsonb,
    prices jsonb DEFAULT '[]'::jsonb,
    media jsonb DEFAULT '[]'::jsonb,
    has_affiliate_link boolean DEFAULT false,
    has_price_info boolean DEFAULT false,
    has_media boolean DEFAULT false,
    sent_at timestamp without time zone,
    captured_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: addon_messages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.addon_messages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: addon_messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.addon_messages_id_seq OWNED BY public.addon_messages.id;


--
-- Name: admin_audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admin_audit_logs (
    id integer NOT NULL,
    admin_user_id integer NOT NULL,
    action character varying(100) NOT NULL,
    target_type character varying(50),
    target_id character varying(100),
    details jsonb DEFAULT '{}'::jsonb,
    ip_address character varying(45),
    user_agent text,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: admin_audit_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.admin_audit_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: admin_audit_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.admin_audit_logs_id_seq OWNED BY public.admin_audit_logs.id;


--
-- Name: admins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admins (
    admin_id integer NOT NULL,
    username character varying(50) NOT NULL,
    password_hash character varying(255) NOT NULL,
    full_name character varying(100) NOT NULL,
    email character varying(255) NOT NULL,
    role character varying(20) DEFAULT 'support'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    last_login timestamp without time zone,
    CONSTRAINT admins_role_check CHECK (((role)::text = ANY (ARRAY[('super_admin'::character varying)::text, ('admin'::character varying)::text, ('support'::character varying)::text])))
);


--
-- Name: admins_admin_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.admins_admin_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: admins_admin_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.admins_admin_id_seq OWNED BY public.admins.admin_id;


--
-- Name: announcement_comments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.announcement_comments (
    id integer NOT NULL,
    announcement_id integer NOT NULL,
    user_id integer NOT NULL,
    parent_id integer,
    content text NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: announcement_comments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.announcement_comments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: announcement_comments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.announcement_comments_id_seq OWNED BY public.announcement_comments.id;


--
-- Name: announcement_likes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.announcement_likes (
    id integer NOT NULL,
    announcement_id integer NOT NULL,
    user_id integer NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: announcement_likes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.announcement_likes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: announcement_likes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.announcement_likes_id_seq OWNED BY public.announcement_likes.id;


--
-- Name: announcements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.announcements (
    id integer NOT NULL,
    title character varying(500) NOT NULL,
    content text NOT NULL,
    type character varying(20) DEFAULT 'info'::character varying,
    icon character varying(10) DEFAULT '📢'::character varying,
    is_pinned boolean DEFAULT false,
    is_active boolean DEFAULT true,
    author_id integer,
    published_at timestamp without time zone DEFAULT now(),
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    like_count integer DEFAULT 0,
    comment_count integer DEFAULT 0,
    source character varying(50)
);


--
-- Name: announcements_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.announcements_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: announcements_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.announcements_id_seq OWNED BY public.announcements.id;


--
-- Name: approval_workflows; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.approval_workflows (
    id integer NOT NULL,
    workflow_type character varying(50) NOT NULL,
    target_id integer NOT NULL,
    target_type character varying(50) NOT NULL,
    requester_id integer NOT NULL,
    approver_id integer,
    status character varying(20) DEFAULT 'pending'::character varying,
    request_data jsonb DEFAULT '{}'::jsonb,
    reason text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    approved_at timestamp without time zone,
    response_note text
);


--
-- Name: approval_workflows_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.approval_workflows_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: approval_workflows_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.approval_workflows_id_seq OWNED BY public.approval_workflows.id;


--
-- Name: bank_accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bank_accounts (
    bank_account_id integer NOT NULL,
    user_id integer NOT NULL,
    bank_code character varying(20) NOT NULL,
    bank_name character varying(100) NOT NULL,
    bank_short_name character varying(50) NOT NULL,
    bank_logo character varying(255),
    account_number character varying(50) NOT NULL,
    account_holder_name character varying(100) NOT NULL,
    is_default boolean DEFAULT false,
    is_verified boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: TABLE bank_accounts; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.bank_accounts IS 'User bank accounts for withdrawal';


--
-- Name: COLUMN bank_accounts.bank_code; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bank_accounts.bank_code IS 'Bank code from VietQR API (e.g., VCB, TCB, MB)';


--
-- Name: COLUMN bank_accounts.bank_name; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bank_accounts.bank_name IS 'Full bank name';


--
-- Name: COLUMN bank_accounts.bank_short_name; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bank_accounts.bank_short_name IS 'Short bank name for display';


--
-- Name: COLUMN bank_accounts.bank_logo; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bank_accounts.bank_logo IS 'Bank logo URL from VietQR CDN';


--
-- Name: COLUMN bank_accounts.is_default; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bank_accounts.is_default IS 'Default account for withdrawal';


--
-- Name: COLUMN bank_accounts.is_verified; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.bank_accounts.is_verified IS 'Account verified by admin';


--
-- Name: bank_accounts_bank_account_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.bank_accounts_bank_account_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: bank_accounts_bank_account_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.bank_accounts_bank_account_id_seq OWNED BY public.bank_accounts.bank_account_id;


--
-- Name: banners; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.banners (
    banner_id integer NOT NULL,
    title character varying(200) NOT NULL,
    image_url character varying(500) NOT NULL,
    link_url character varying(500),
    link_type character varying(20) DEFAULT 'web'::character varying,
    target_id integer,
    platform character varying(20) DEFAULT 'all'::character varying,
    sort_order integer DEFAULT 0,
    is_active boolean DEFAULT true,
    starts_at timestamp with time zone,
    expires_at timestamp with time zone,
    click_count integer DEFAULT 0,
    created_by integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: banners_banner_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.banners_banner_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: banners_banner_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.banners_banner_id_seq OWNED BY public.banners.banner_id;


--
-- Name: cashback_offers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cashback_offers (
    offer_id integer NOT NULL,
    merchant_id integer NOT NULL,
    offer_title character varying(255) NOT NULL,
    cashback_rate numeric(5,2) NOT NULL,
    cashback_type character varying(20) DEFAULT 'percentage'::character varying,
    max_cashback numeric(10,2),
    start_date timestamp without time zone NOT NULL,
    end_date timestamp without time zone NOT NULL,
    is_active boolean DEFAULT true,
    terms_conditions text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT cashback_offers_cashback_type_check CHECK (((cashback_type)::text = ANY (ARRAY[('percentage'::character varying)::text, ('fixed'::character varying)::text])))
);


--
-- Name: cashback_offers_offer_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cashback_offers_offer_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cashback_offers_offer_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cashback_offers_offer_id_seq OWNED BY public.cashback_offers.offer_id;


--
-- Name: cashback_transactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cashback_transactions (
    transaction_id integer NOT NULL,
    user_id integer NOT NULL,
    merchant_id integer NOT NULL,
    click_id integer,
    order_id character varying(100) NOT NULL,
    order_amount numeric(12,2) NOT NULL,
    cashback_amount numeric(10,2) NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying,
    purchase_date timestamp without time zone NOT NULL,
    confirmed_date timestamp without time zone,
    approved_date timestamp without time zone,
    rejected_date timestamp without time zone,
    rejection_reason text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    item_name character varying(500),
    cashback_rate numeric(5,2) DEFAULT 0,
    estimated_approve_date timestamp without time zone,
    CONSTRAINT cashback_transactions_status_check CHECK (((status)::text = ANY (ARRAY[('pending'::character varying)::text, ('confirmed'::character varying)::text, ('approved'::character varying)::text, ('rejected'::character varying)::text, ('paid'::character varying)::text])))
);


--
-- Name: COLUMN cashback_transactions.item_name; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.cashback_transactions.item_name IS 'Product name from Shopee order item';


--
-- Name: COLUMN cashback_transactions.cashback_rate; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.cashback_transactions.cashback_rate IS 'Cashback rate percentage for this transaction';


--
-- Name: cashback_transactions_transaction_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cashback_transactions_transaction_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cashback_transactions_transaction_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cashback_transactions_transaction_id_seq OWNED BY public.cashback_transactions.transaction_id;


--
-- Name: categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.categories (
    category_id integer NOT NULL,
    category_name character varying(100) NOT NULL,
    slug character varying(100) NOT NULL,
    icon_url character varying(255),
    display_order integer DEFAULT 0,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: categories_category_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.categories_category_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: categories_category_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.categories_category_id_seq OWNED BY public.categories.category_id;


--
-- Name: chat_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chat_messages (
    id integer NOT NULL,
    room_id integer NOT NULL,
    user_id integer NOT NULL,
    content text NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    image_url text
);


--
-- Name: TABLE chat_messages; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.chat_messages IS 'Tin nhắn trong các phòng chat';


--
-- Name: chat_messages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.chat_messages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: chat_messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.chat_messages_id_seq OWNED BY public.chat_messages.id;


--
-- Name: chat_rooms; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chat_rooms (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    icon character varying(50),
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    slug character varying(100),
    icon_emoji character varying(10) DEFAULT '💬'::character varying,
    sort_order integer DEFAULT 0
);


--
-- Name: TABLE chat_rooms; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.chat_rooms IS 'Các phòng chat cố định';


--
-- Name: COLUMN chat_rooms.slug; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.chat_rooms.slug IS 'URL-friendly identifier';


--
-- Name: COLUMN chat_rooms.icon_emoji; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.chat_rooms.icon_emoji IS 'Emoji icon for the room';


--
-- Name: COLUMN chat_rooms.sort_order; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.chat_rooms.sort_order IS 'Order for display';


--
-- Name: chat_rooms_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.chat_rooms_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: chat_rooms_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.chat_rooms_id_seq OWNED BY public.chat_rooms.id;


--
-- Name: chatbot_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chatbot_sessions (
    id integer NOT NULL,
    user_id integer NOT NULL,
    platform character varying(20) NOT NULL,
    platform_user_id character varying(255) NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE chatbot_sessions; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.chatbot_sessions IS 'Bảng lưu phiên chatbot (Messenger/Telegram)';


--
-- Name: chatbot_sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.chatbot_sessions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: chatbot_sessions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.chatbot_sessions_id_seq OWNED BY public.chatbot_sessions.id;


--
-- Name: click_tracking; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.click_tracking (
    click_id integer NOT NULL,
    user_id integer NOT NULL,
    offer_id integer NOT NULL,
    tracking_token character varying(100) NOT NULL,
    ip_address character varying(45),
    user_agent text,
    clicked_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    expires_at timestamp without time zone NOT NULL,
    is_converted boolean DEFAULT false,
    device_fingerprint character varying(50)
);


--
-- Name: click_tracking_click_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.click_tracking_click_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: click_tracking_click_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.click_tracking_click_id_seq OWNED BY public.click_tracking.click_id;


--
-- Name: cms_careers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cms_careers (
    career_id integer NOT NULL,
    slug character varying(255) NOT NULL,
    title character varying(255) NOT NULL,
    department character varying(100),
    location character varying(255) DEFAULT 'TP. Hồ Chí Minh'::character varying,
    employment_type character varying(50) DEFAULT 'full-time'::character varying,
    experience_level character varying(50),
    salary_range character varying(100),
    description text,
    requirements text,
    benefits text,
    application_email character varying(255) DEFAULT 'hr@tienve.vn'::character varying,
    status character varying(20) DEFAULT 'draft'::character varying,
    is_featured boolean DEFAULT false,
    expires_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT cms_careers_employment_type_check CHECK (((employment_type)::text = ANY (ARRAY[('full-time'::character varying)::text, ('part-time'::character varying)::text, ('contract'::character varying)::text, ('internship'::character varying)::text, ('remote'::character varying)::text]))),
    CONSTRAINT cms_careers_experience_level_check CHECK (((experience_level)::text = ANY (ARRAY[('fresher'::character varying)::text, ('junior'::character varying)::text, ('mid'::character varying)::text, ('senior'::character varying)::text, ('lead'::character varying)::text, ('manager'::character varying)::text]))),
    CONSTRAINT cms_careers_status_check CHECK (((status)::text = ANY (ARRAY[('draft'::character varying)::text, ('published'::character varying)::text, ('closed'::character varying)::text])))
);


--
-- Name: TABLE cms_careers; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.cms_careers IS 'Vị trí tuyển dụng';


--
-- Name: cms_careers_career_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cms_careers_career_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cms_careers_career_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cms_careers_career_id_seq OWNED BY public.cms_careers.career_id;


--
-- Name: cms_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cms_categories (
    category_id integer NOT NULL,
    slug character varying(100) NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    type character varying(50) NOT NULL,
    icon character varying(100),
    sort_order integer DEFAULT 0,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT cms_categories_type_check CHECK (((type)::text = ANY (ARRAY[('blog'::character varying)::text, ('press'::character varying)::text, ('career'::character varying)::text, ('partnership'::character varying)::text, ('faq'::character varying)::text, ('guide'::character varying)::text])))
);


--
-- Name: TABLE cms_categories; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.cms_categories IS 'Danh mục cho CMS (FAQ, Blog, Press, Career...)';


--
-- Name: cms_categories_category_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cms_categories_category_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cms_categories_category_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cms_categories_category_id_seq OWNED BY public.cms_categories.category_id;


--
-- Name: cms_contacts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cms_contacts (
    contact_id integer NOT NULL,
    name character varying(255) NOT NULL,
    email character varying(255) NOT NULL,
    phone character varying(20),
    subject character varying(255),
    message text NOT NULL,
    category character varying(50) DEFAULT 'general'::character varying,
    status character varying(20) DEFAULT 'new'::character varying,
    reply text,
    replied_by integer,
    replied_at timestamp without time zone,
    ip_address character varying(45),
    user_agent text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT cms_contacts_category_check CHECK (((category)::text = ANY (ARRAY[('general'::character varying)::text, ('support'::character varying)::text, ('partnership'::character varying)::text, ('press'::character varying)::text, ('feedback'::character varying)::text, ('complaint'::character varying)::text]))),
    CONSTRAINT cms_contacts_status_check CHECK (((status)::text = ANY (ARRAY[('new'::character varying)::text, ('read'::character varying)::text, ('replied'::character varying)::text, ('resolved'::character varying)::text, ('spam'::character varying)::text])))
);


--
-- Name: TABLE cms_contacts; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.cms_contacts IS 'Tin nhắn liên hệ';


--
-- Name: cms_contacts_contact_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cms_contacts_contact_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cms_contacts_contact_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cms_contacts_contact_id_seq OWNED BY public.cms_contacts.contact_id;


--
-- Name: cms_faqs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cms_faqs (
    faq_id integer NOT NULL,
    category_id integer,
    question text NOT NULL,
    answer text NOT NULL,
    sort_order integer DEFAULT 0,
    is_featured boolean DEFAULT false,
    is_active boolean DEFAULT true,
    view_count integer DEFAULT 0,
    helpful_count integer DEFAULT 0,
    not_helpful_count integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: TABLE cms_faqs; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.cms_faqs IS 'Câu hỏi thường gặp';


--
-- Name: cms_faqs_faq_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cms_faqs_faq_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cms_faqs_faq_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cms_faqs_faq_id_seq OWNED BY public.cms_faqs.faq_id;


--
-- Name: cms_partnerships; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cms_partnerships (
    partnership_id integer NOT NULL,
    company_name character varying(255) NOT NULL,
    contact_name character varying(255) NOT NULL,
    email character varying(255) NOT NULL,
    phone character varying(20),
    website character varying(500),
    partnership_type character varying(50),
    message text,
    status character varying(20) DEFAULT 'pending'::character varying,
    notes text,
    reviewed_by integer,
    reviewed_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT cms_partnerships_partnership_type_check CHECK (((partnership_type)::text = ANY (ARRAY[('merchant'::character varying)::text, ('affiliate'::character varying)::text, ('advertiser'::character varying)::text, ('technology'::character varying)::text, ('other'::character varying)::text]))),
    CONSTRAINT cms_partnerships_status_check CHECK (((status)::text = ANY (ARRAY[('pending'::character varying)::text, ('reviewing'::character varying)::text, ('approved'::character varying)::text, ('rejected'::character varying)::text])))
);


--
-- Name: TABLE cms_partnerships; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.cms_partnerships IS 'Đơn đăng ký hợp tác';


--
-- Name: cms_partnerships_partnership_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cms_partnerships_partnership_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cms_partnerships_partnership_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cms_partnerships_partnership_id_seq OWNED BY public.cms_partnerships.partnership_id;


--
-- Name: cms_posts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cms_posts (
    post_id integer NOT NULL,
    category_id integer,
    slug character varying(255) NOT NULL,
    title character varying(500) NOT NULL,
    excerpt text,
    content text,
    featured_image character varying(500),
    type character varying(50) NOT NULL,
    status character varying(20) DEFAULT 'draft'::character varying,
    author_id integer,
    view_count integer DEFAULT 0,
    is_featured boolean DEFAULT false,
    published_at timestamp without time zone,
    meta_title character varying(255),
    meta_description text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    featured_image_id integer,
    content_markdown text,
    focus_keyword character varying(255),
    secondary_keywords jsonb DEFAULT '[]'::jsonb,
    tags jsonb DEFAULT '[]'::jsonb,
    featured_image_alt character varying(500),
    word_count integer DEFAULT 0,
    reading_time integer DEFAULT 0,
    schema_markup jsonb,
    source_url character varying(500),
    source_author character varying(255),
    all_images jsonb DEFAULT '[]'::jsonb,
    all_shopee_links jsonb DEFAULT '[]'::jsonb,
    source_title character varying(255),
    CONSTRAINT cms_posts_status_check CHECK (((status)::text = ANY (ARRAY[('draft'::character varying)::text, ('published'::character varying)::text, ('archived'::character varying)::text]))),
    CONSTRAINT cms_posts_type_check CHECK (((type)::text = ANY (ARRAY[('blog'::character varying)::text, ('press'::character varying)::text, ('guide'::character varying)::text, ('faq'::character varying)::text])))
);


--
-- Name: TABLE cms_posts; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.cms_posts IS 'Bài viết CMS (blog, press, guide)';


--
-- Name: cms_posts_post_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cms_posts_post_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cms_posts_post_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cms_posts_post_id_seq OWNED BY public.cms_posts.post_id;


--
-- Name: cms_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cms_settings (
    setting_id integer NOT NULL,
    key character varying(100) NOT NULL,
    value text,
    type character varying(20) DEFAULT 'text'::character varying,
    group_name character varying(50) DEFAULT 'general'::character varying,
    description character varying(500),
    is_public boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT cms_settings_type_check CHECK (((type)::text = ANY (ARRAY[('text'::character varying)::text, ('number'::character varying)::text, ('boolean'::character varying)::text, ('json'::character varying)::text, ('html'::character varying)::text])))
);


--
-- Name: TABLE cms_settings; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.cms_settings IS 'Cài đặt website';


--
-- Name: cms_settings_setting_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.cms_settings_setting_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: cms_settings_setting_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.cms_settings_setting_id_seq OWNED BY public.cms_settings.setting_id;


--
-- Name: coin_config; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.coin_config (
    id integer NOT NULL,
    cashback_rate numeric(10,4) DEFAULT 21.74 NOT NULL,
    withdraw_rate numeric(10,4) DEFAULT 20.00 NOT NULL,
    voucher_rate numeric(10,4) DEFAULT 22.70 NOT NULL,
    min_withdraw_coins bigint DEFAULT 2500 NOT NULL,
    max_withdraw_coins bigint,
    platform_commission_percent integer DEFAULT 60 NOT NULL,
    user_commission_percent integer DEFAULT 40 NOT NULL,
    referral_bonus_coins bigint DEFAULT 2300 NOT NULL,
    referee_bonus_coins bigint DEFAULT 460 NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: coin_config_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.coin_config_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: coin_config_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.coin_config_id_seq OWNED BY public.coin_config.id;


--
-- Name: coin_transactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.coin_transactions (
    id integer NOT NULL,
    user_id integer NOT NULL,
    amount bigint NOT NULL,
    balance_after bigint NOT NULL,
    type character varying(30) NOT NULL,
    rate_applied numeric(10,4),
    vnd_equivalent numeric(12,2),
    reference_type character varying(50),
    reference_id character varying(100),
    description text,
    metadata jsonb DEFAULT '{}'::jsonb,
    created_at timestamp without time zone DEFAULT now(),
    CONSTRAINT coin_transactions_type_check CHECK (((type)::text = ANY (ARRAY[('cashback'::character varying)::text, ('withdraw'::character varying)::text, ('redeem'::character varying)::text, ('bonus'::character varying)::text, ('referral'::character varying)::text, ('referee'::character varying)::text, ('adjustment'::character varying)::text, ('migration'::character varying)::text])))
);


--
-- Name: coin_transactions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.coin_transactions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: coin_transactions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.coin_transactions_id_seq OWNED BY public.coin_transactions.id;


--
-- Name: collection_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.collection_items (
    id integer NOT NULL,
    collection_id integer NOT NULL,
    saved_product_id integer NOT NULL,
    sort_order integer DEFAULT 0,
    note text,
    created_at timestamp without time zone DEFAULT now(),
    affiliate_url text,
    short_url character varying(500)
);


--
-- Name: collection_items_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.collection_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: collection_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.collection_items_id_seq OWNED BY public.collection_items.id;


--
-- Name: collections; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.collections (
    id integer NOT NULL,
    user_id integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    slug character varying(100) NOT NULL,
    cover_image text,
    is_public boolean DEFAULT true,
    view_count integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    total_bonus_xu integer DEFAULT 0,
    total_referral_orders integer DEFAULT 0
);


--
-- Name: collections_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.collections_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: collections_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.collections_id_seq OWNED BY public.collections.id;


--
-- Name: coupon_claims; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.coupon_claims (
    id integer NOT NULL,
    coupon_id integer NOT NULL,
    user_id integer NOT NULL,
    status character varying(20) DEFAULT 'saved'::character varying NOT NULL,
    used_at timestamp without time zone,
    order_id character varying(100),
    discount_applied numeric(12,2),
    claimed_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE coupon_claims; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.coupon_claims IS 'User coupon claims — lưu/sử dụng coupon';


--
-- Name: COLUMN coupon_claims.status; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.coupon_claims.status IS 'saved | used | expired';


--
-- Name: coupon_claims_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.coupon_claims_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: coupon_claims_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.coupon_claims_id_seq OWNED BY public.coupon_claims.id;


--
-- Name: coupons; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.coupons (
    id integer NOT NULL,
    code character varying(50) NOT NULL,
    title character varying(200) NOT NULL,
    description text,
    image_url character varying(500),
    discount_type character varying(20) DEFAULT 'percentage'::character varying NOT NULL,
    discount_value numeric(12,2) DEFAULT 0 NOT NULL,
    max_discount numeric(12,2),
    min_spend numeric(12,2) DEFAULT 0,
    merchant_id integer,
    category_id integer,
    platform character varying(50),
    total_quantity integer,
    used_count integer DEFAULT 0 NOT NULL,
    per_user_limit integer DEFAULT 1 NOT NULL,
    starts_at timestamp without time zone DEFAULT now() NOT NULL,
    expires_at timestamp without time zone,
    is_active boolean DEFAULT true NOT NULL,
    is_featured boolean DEFAULT false NOT NULL,
    is_public boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    terms text,
    created_by integer,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE coupons; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.coupons IS 'Platform-managed coupons/vouchers (admin tạo)';


--
-- Name: COLUMN coupons.discount_type; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.coupons.discount_type IS 'percentage | fixed | free_shipping | cashback_boost';


--
-- Name: COLUMN coupons.platform; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.coupons.platform IS 'shopee | lazada | tiktok | all — sàn áp dụng';


--
-- Name: coupons_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.coupons_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: coupons_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.coupons_id_seq OWNED BY public.coupons.id;


--
-- Name: daily_checkin_clicks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.daily_checkin_clicks (
    id integer NOT NULL,
    user_id integer NOT NULL,
    checkin_date date NOT NULL,
    affiliate_link text NOT NULL,
    sub_id1 character varying(50) DEFAULT 'TienVe'::character varying NOT NULL,
    sub_id2 character varying(50),
    sub_id3 character varying(50) NOT NULL,
    generated_at timestamp without time zone DEFAULT now() NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    shopee_click_id character varying(100),
    shopee_click_time integer,
    shopee_click_region character varying(50),
    shopee_sub_id character varying(200),
    shopee_raw_response jsonb,
    verified_at timestamp without time zone,
    verify_attempts integer DEFAULT 0 NOT NULL,
    last_verify_at timestamp without time zone,
    fail_reason character varying(200),
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    mission_number integer DEFAULT 1 NOT NULL
);


--
-- Name: daily_checkin_clicks_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.daily_checkin_clicks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: daily_checkin_clicks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.daily_checkin_clicks_id_seq OWNED BY public.daily_checkin_clicks.id;


--
-- Name: daily_checkins; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.daily_checkins (
    id integer NOT NULL,
    user_id integer NOT NULL,
    checkin_date date NOT NULL,
    xu_earned integer DEFAULT 10 NOT NULL,
    streak_count integer DEFAULT 1 NOT NULL,
    bonus_xu integer DEFAULT 0 NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: daily_checkins_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.daily_checkins_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: daily_checkins_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.daily_checkins_id_seq OWNED BY public.daily_checkins.id;


--
-- Name: event_prizes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.event_prizes (
    id integer NOT NULL,
    event_id integer NOT NULL,
    label character varying(200) NOT NULL,
    xu_amount bigint DEFAULT 0,
    probability numeric(8,6) DEFAULT 0,
    max_wins integer DEFAULT 0,
    current_wins integer DEFAULT 0,
    image_url character varying(500),
    color character varying(7),
    type character varying(30) DEFAULT 'xu'::character varying,
    sort_order integer DEFAULT 0,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE event_prizes; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.event_prizes IS 'Giải thưởng sự kiện (vòng quay, cào thẻ, ...)';


--
-- Name: event_prizes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.event_prizes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: event_prizes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.event_prizes_id_seq OWNED BY public.event_prizes.id;


--
-- Name: events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.events (
    id integer NOT NULL,
    name character varying(200) NOT NULL,
    slug character varying(200) NOT NULL,
    short_description character varying(500),
    description text,
    type character varying(30) DEFAULT 'minigame'::character varying NOT NULL,
    status character varying(20) DEFAULT 'draft'::character varying NOT NULL,
    banner_url character varying(500),
    thumbnail_url character varying(500),
    start_date timestamp without time zone NOT NULL,
    end_date timestamp without time zone NOT NULL,
    total_budget_xu bigint DEFAULT 0,
    spent_xu bigint DEFAULT 0,
    max_plays_per_day integer DEFAULT 3,
    play_cost_xu bigint DEFAULT 0,
    min_rank character varying(30),
    require_verified boolean DEFAULT false,
    is_featured boolean DEFAULT false,
    sort_order integer DEFAULT 0,
    config jsonb DEFAULT '{}'::jsonb,
    total_plays integer DEFAULT 0,
    total_participants integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE events; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.events IS 'Sự kiện trên nền tảng TienVe (events.tienve.vn)';


--
-- Name: events_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.events_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: events_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.events_id_seq OWNED BY public.events.id;


--
-- Name: facebook_auth; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.facebook_auth (
    id integer NOT NULL,
    user_id integer NOT NULL,
    facebook_id character varying(255) NOT NULL,
    facebook_email character varying(255),
    facebook_name character varying(100),
    facebook_avatar_url text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE facebook_auth; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.facebook_auth IS 'Bảng lưu thông tin đăng nhập Facebook của user';


--
-- Name: facebook_auth_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.facebook_auth_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: facebook_auth_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.facebook_auth_id_seq OWNED BY public.facebook_auth.id;


--
-- Name: fingerprint_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fingerprint_logs (
    id integer NOT NULL,
    fingerprint character varying(50) NOT NULL,
    user_id integer,
    ip_address character varying(45),
    user_agent text,
    components jsonb,
    confidence integer DEFAULT 0,
    context_type character varying(20) NOT NULL,
    context_id integer,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: fingerprint_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.fingerprint_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: fingerprint_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.fingerprint_logs_id_seq OWNED BY public.fingerprint_logs.id;


--
-- Name: game_plays; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.game_plays (
    id integer NOT NULL,
    user_id integer NOT NULL,
    event_id integer NOT NULL,
    minigame_id integer NOT NULL,
    status character varying(20) DEFAULT 'started'::character varying,
    xu_reward bigint DEFAULT 0,
    xu_cost bigint DEFAULT 0,
    prize_label character varying(200),
    score integer DEFAULT 0,
    server_seed character varying(64) NOT NULL,
    client_seed character varying(64),
    result_data jsonb,
    ip_address character varying(45),
    user_agent character varying(500),
    play_duration_ms integer,
    coin_transaction_id integer,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE game_plays; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.game_plays IS 'Lịch sử mỗi lượt chơi minigame (anti-cheat enabled)';


--
-- Name: game_plays_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.game_plays_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: game_plays_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.game_plays_id_seq OWNED BY public.game_plays.id;


--
-- Name: ip_blacklist; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ip_blacklist (
    id integer NOT NULL,
    ip_address character varying(45) NOT NULL,
    reason text,
    threat_type character varying(50),
    expires_at timestamp without time zone,
    created_by integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    is_active boolean DEFAULT true
);


--
-- Name: ip_blacklist_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.ip_blacklist_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: ip_blacklist_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.ip_blacklist_id_seq OWNED BY public.ip_blacklist.id;


--
-- Name: ip_whitelist; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ip_whitelist (
    id integer NOT NULL,
    ip_address character varying(45) NOT NULL,
    cidr character varying(45),
    description text,
    created_by integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    is_active boolean DEFAULT true
);


--
-- Name: ip_whitelist_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.ip_whitelist_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: ip_whitelist_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.ip_whitelist_id_seq OWNED BY public.ip_whitelist.id;


--
-- Name: lazada_configs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lazada_configs (
    id integer NOT NULL,
    cookie text NOT NULL,
    token character varying(100),
    app_key character varying(20) DEFAULT '23868882'::character varying NOT NULL,
    campaigns jsonb DEFAULT '[]'::jsonb NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    last_synced_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: lazada_configs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lazada_configs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lazada_configs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lazada_configs_id_seq OWNED BY public.lazada_configs.id;


--
-- Name: lazada_products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lazada_products (
    id integer NOT NULL,
    campaign_id character varying(50) NOT NULL,
    activity_id character varying(20) NOT NULL,
    item_id character varying(50) NOT NULL,
    title text NOT NULL,
    price character varying(50),
    discount_percent character varying(20),
    commission character varying(20),
    sold_count character varying(50),
    link text,
    affiliate_link text,
    image_url text,
    raw_data jsonb,
    synced_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: lazada_products_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lazada_products_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lazada_products_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lazada_products_id_seq OWNED BY public.lazada_products.id;


--
-- Name: managed_flash_deals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.managed_flash_deals (
    id integer NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    merchant_id integer,
    merchant_name character varying(255),
    product_url text,
    image_url text,
    original_price numeric(15,2),
    deal_price numeric(15,2) NOT NULL,
    discount_percent integer DEFAULT 0,
    cashback_rate numeric(5,2) DEFAULT 0,
    cashback_extra text,
    stock integer DEFAULT 0,
    sold integer DEFAULT 0,
    start_time timestamp without time zone NOT NULL,
    end_time timestamp without time zone NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    is_featured boolean DEFAULT false NOT NULL,
    priority integer DEFAULT 0,
    deal_type character varying(50) DEFAULT 'flash_sale'::character varying,
    platform character varying(50) DEFAULT 'shopee'::character varying,
    created_by integer,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE managed_flash_deals; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.managed_flash_deals IS 'Admin-managed flash deals (separate from Piggi proxy)';


--
-- Name: COLUMN managed_flash_deals.cashback_extra; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.managed_flash_deals.cashback_extra IS 'Display text for extra cashback info';


--
-- Name: COLUMN managed_flash_deals.priority; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.managed_flash_deals.priority IS 'Higher = shown first';


--
-- Name: COLUMN managed_flash_deals.deal_type; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.managed_flash_deals.deal_type IS 'flash_sale | daily_deal | exclusive | clearance';


--
-- Name: managed_flash_deals_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.managed_flash_deals_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: managed_flash_deals_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.managed_flash_deals_id_seq OWNED BY public.managed_flash_deals.id;


--
-- Name: media; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.media (
    media_id integer NOT NULL,
    original_name character varying(255) NOT NULL,
    file_name character varying(255) NOT NULL,
    mime_type character varying(100) NOT NULL,
    file_size integer NOT NULL,
    type character varying(50) DEFAULT 'general'::character varying NOT NULL,
    width integer,
    height integer,
    original_url character varying(500) NOT NULL,
    variants jsonb,
    user_id integer,
    entity_type character varying(50),
    entity_id integer,
    alt character varying(255),
    caption character varying(500),
    is_public boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: TABLE media; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.media IS 'Stores uploaded media files metadata with R2 CDN URLs and variants';


--
-- Name: COLUMN media.type; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.media.type IS 'Media type: avatar, blog, merchant, banner, general';


--
-- Name: COLUMN media.variants; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.media.variants IS 'JSON object containing optimized variants: thumbnail, small, medium, large, webp, avif';


--
-- Name: media_media_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.media_media_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: media_media_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.media_media_id_seq OWNED BY public.media.media_id;


--
-- Name: merchants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.merchants (
    merchant_id integer NOT NULL,
    merchant_name character varying(200) NOT NULL,
    logo_url character varying(255),
    description text,
    website_url character varying(255) NOT NULL,
    category_id integer,
    commission_rate numeric(5,2) NOT NULL,
    is_active boolean DEFAULT true,
    is_featured boolean DEFAULT false,
    click_count integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: merchants_merchant_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.merchants_merchant_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: merchants_merchant_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.merchants_merchant_id_seq OWNED BY public.merchants.merchant_id;


--
-- Name: messenger_link_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.messenger_link_tokens (
    id integer NOT NULL,
    psid character varying(255) NOT NULL,
    token character varying(64) NOT NULL,
    is_used boolean DEFAULT false,
    user_id integer,
    expires_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE messenger_link_tokens; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.messenger_link_tokens IS 'Bảng lưu token liên kết tài khoản Messenger';


--
-- Name: COLUMN messenger_link_tokens.psid; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.messenger_link_tokens.psid IS 'Messenger Page-scoped User ID';


--
-- Name: COLUMN messenger_link_tokens.token; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.messenger_link_tokens.token IS 'Token bảo mật để verify request';


--
-- Name: COLUMN messenger_link_tokens.is_used; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.messenger_link_tokens.is_used IS 'Đánh dấu token đã dùng (chỉ dùng 1 lần)';


--
-- Name: COLUMN messenger_link_tokens.user_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.messenger_link_tokens.user_id IS 'User ID sau khi liên kết thành công';


--
-- Name: COLUMN messenger_link_tokens.expires_at; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.messenger_link_tokens.expires_at IS 'Thời điểm hết hạn (15 phút sau tạo)';


--
-- Name: messenger_link_tokens_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.messenger_link_tokens_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: messenger_link_tokens_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.messenger_link_tokens_id_seq OWNED BY public.messenger_link_tokens.id;


--
-- Name: minigames; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.minigames (
    id integer NOT NULL,
    event_id integer NOT NULL,
    name character varying(200) NOT NULL,
    game_type character varying(30) NOT NULL,
    instructions text,
    thumbnail_url character varying(500),
    is_active boolean DEFAULT true,
    game_config jsonb DEFAULT '{}'::jsonb,
    prize_config jsonb DEFAULT '{}'::jsonb,
    sort_order integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE minigames; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.minigames IS 'Cấu hình minigame cho từng sự kiện';


--
-- Name: minigames_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.minigames_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: minigames_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.minigames_id_seq OWNED BY public.minigames.id;


--
-- Name: mission_banned_users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mission_banned_users (
    id integer NOT NULL,
    user_id integer NOT NULL,
    reason text,
    banned_by integer,
    banned_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: mission_banned_users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.mission_banned_users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: mission_banned_users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.mission_banned_users_id_seq OWNED BY public.mission_banned_users.id;


--
-- Name: mission_submissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mission_submissions (
    submission_id integer NOT NULL,
    mission_id integer NOT NULL,
    user_id integer NOT NULL,
    proof_image_url text,
    proof_link text,
    note text,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    reward_xu integer DEFAULT 0,
    reviewed_by integer,
    reviewed_at timestamp with time zone,
    reject_reason text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: mission_submissions_submission_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.mission_submissions_submission_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: mission_submissions_submission_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.mission_submissions_submission_id_seq OWNED BY public.mission_submissions.submission_id;


--
-- Name: missions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.missions (
    mission_id integer NOT NULL,
    title character varying(200) NOT NULL,
    description text,
    instructions text,
    image_url text,
    reward_xu integer DEFAULT 0 NOT NULL,
    reward_description character varying(200),
    max_per_user integer DEFAULT 1,
    max_total integer,
    completed_count integer DEFAULT 0 NOT NULL,
    requires_proof boolean DEFAULT true NOT NULL,
    proof_type character varying(50) DEFAULT 'screenshot'::character varying,
    category character varying(50) DEFAULT 'social'::character varying,
    priority integer DEFAULT 0,
    starts_at timestamp with time zone DEFAULT now(),
    expires_at timestamp with time zone,
    is_active boolean DEFAULT true NOT NULL,
    created_by integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    mission_code character varying(30),
    budget integer DEFAULT 0,
    budget_used integer DEFAULT 0,
    notes text,
    upload_notes text
);


--
-- Name: missions_mission_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.missions_mission_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: missions_mission_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.missions_mission_id_seq OWNED BY public.missions.mission_id;


--
-- Name: mobile_extensions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.mobile_extensions (
    id integer NOT NULL,
    module_key character varying(100) NOT NULL,
    display_name character varying(150) NOT NULL,
    placement character varying(100) NOT NULL,
    render_type character varying(50) NOT NULL,
    icon character varying(100),
    title character varying(150),
    subtitle text,
    description text,
    action_type character varying(50) NOT NULL,
    action_value text,
    supported_platforms jsonb DEFAULT '["ios"]'::jsonb NOT NULL,
    config_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    start_at timestamp without time zone,
    end_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: mobile_extensions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.mobile_extensions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: mobile_extensions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.mobile_extensions_id_seq OWNED BY public.mobile_extensions.id;


--
-- Name: moderation_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.moderation_reports (
    report_id integer NOT NULL,
    reporter_user_id integer NOT NULL,
    target_type character varying(32) NOT NULL,
    target_id integer NOT NULL,
    reason character varying(32) NOT NULL,
    note text,
    status character varying(32) DEFAULT 'pending'::character varying NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    reviewed_by integer,
    reviewed_at timestamp without time zone,
    admin_note text,
    CONSTRAINT chk_moderation_reports_reason CHECK (((reason)::text = ANY ((ARRAY['spam'::character varying, 'abuse'::character varying, 'adult'::character varying, 'scam'::character varying, 'other'::character varying])::text[]))),
    CONSTRAINT chk_moderation_reports_status CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'reviewed'::character varying, 'dismissed'::character varying, 'actioned'::character varying])::text[]))),
    CONSTRAINT chk_moderation_reports_target_type CHECK (((target_type)::text = ANY ((ARRAY['post'::character varying, 'comment'::character varying, 'chat_message'::character varying])::text[])))
);


--
-- Name: moderation_reports_report_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.moderation_reports_report_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: moderation_reports_report_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.moderation_reports_report_id_seq OWNED BY public.moderation_reports.report_id;


--
-- Name: notification_preferences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notification_preferences (
    id integer NOT NULL,
    user_id integer NOT NULL,
    notification_type character varying(50) DEFAULT 'system'::character varying NOT NULL,
    in_app_enabled boolean DEFAULT true NOT NULL,
    telegram_enabled boolean DEFAULT true NOT NULL,
    messenger_enabled boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    email_enabled boolean DEFAULT true
);


--
-- Name: TABLE notification_preferences; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.notification_preferences IS 'User notification preferences per type and channel';


--
-- Name: COLUMN notification_preferences.notification_type; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.notification_preferences.notification_type IS 'cashback | withdrawal | system | promotion';


--
-- Name: COLUMN notification_preferences.in_app_enabled; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.notification_preferences.in_app_enabled IS 'Show in-app notification bell';


--
-- Name: COLUMN notification_preferences.telegram_enabled; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.notification_preferences.telegram_enabled IS 'Send via Telegram bot';


--
-- Name: COLUMN notification_preferences.messenger_enabled; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.notification_preferences.messenger_enabled IS 'Send via Facebook Messenger';


--
-- Name: notification_preferences_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.notification_preferences_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: notification_preferences_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.notification_preferences_id_seq OWNED BY public.notification_preferences.id;


--
-- Name: order_claims; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.order_claims (
    id integer NOT NULL,
    user_id integer NOT NULL,
    order_sn character varying(100) NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    order_amount numeric(12,2) DEFAULT 0,
    cashback_amount numeric(10,2) DEFAULT 0,
    xu_earned integer DEFAULT 0,
    source character varying(50) DEFAULT 'facebook'::character varying,
    sub_id1 character varying(100) DEFAULT 'TienVe'::character varying,
    sub_id2 character varying(100) DEFAULT 'FBGr'::character varying,
    platform_data jsonb,
    fail_reason character varying(500) DEFAULT NULL::character varying,
    verified_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    platform character varying(20) DEFAULT 'shopee'::character varying
);


--
-- Name: order_claims_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.order_claims_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: order_claims_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.order_claims_id_seq OWNED BY public.order_claims.id;


--
-- Name: partner_api_usage; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_api_usage (
    usage_id integer NOT NULL,
    partner_id integer NOT NULL,
    period character varying(7) NOT NULL,
    request_count bigint DEFAULT 0,
    link_converts bigint DEFAULT 0,
    page_views bigint DEFAULT 0,
    unique_clicks bigint DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: partner_api_usage_usage_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.partner_api_usage_usage_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: partner_api_usage_usage_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.partner_api_usage_usage_id_seq OWNED BY public.partner_api_usage.usage_id;


--
-- Name: partner_creatives; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_creatives (
    creative_id integer NOT NULL,
    partner_id integer NOT NULL,
    title character varying(200),
    media_url character varying(500) NOT NULL,
    media_type character varying(20) DEFAULT 'image'::character varying,
    thumbnail_url character varying(500),
    affiliate_url character varying(500),
    product_url character varying(500),
    download_count integer DEFAULT 0,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: partner_creatives_creative_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.partner_creatives_creative_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: partner_creatives_creative_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.partner_creatives_creative_id_seq OWNED BY public.partner_creatives.creative_id;


--
-- Name: partner_extension_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_extension_logs (
    id bigint NOT NULL,
    user_id integer NOT NULL,
    license_id integer,
    action character varying(50) NOT NULL,
    keyword character varying(255),
    items_count integer DEFAULT 0,
    ip_address character varying(45),
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: partner_extension_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.partner_extension_logs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: partner_extension_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.partner_extension_logs_id_seq OWNED BY public.partner_extension_logs.id;


--
-- Name: partner_extension_plans; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_extension_plans (
    id integer NOT NULL,
    code character varying(20) NOT NULL,
    display_name character varying(100) NOT NULL,
    price_monthly bigint DEFAULT 0 NOT NULL,
    price_yearly bigint DEFAULT 0 NOT NULL,
    duration_days integer DEFAULT 30 NOT NULL,
    features jsonb DEFAULT '{}'::jsonb NOT NULL,
    is_active boolean DEFAULT true,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: partner_extension_plans_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.partner_extension_plans_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: partner_extension_plans_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.partner_extension_plans_id_seq OWNED BY public.partner_extension_plans.id;


--
-- Name: partner_landing_pages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_landing_pages (
    page_id integer NOT NULL,
    partner_id integer NOT NULL,
    slug character varying(100) NOT NULL,
    title character varying(200) NOT NULL,
    content_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    seo_title character varying(200),
    seo_description character varying(500),
    og_image character varying(500),
    is_published boolean DEFAULT false,
    view_count integer DEFAULT 0,
    click_count integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: partner_landing_pages_page_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.partner_landing_pages_page_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: partner_landing_pages_page_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.partner_landing_pages_page_id_seq OWNED BY public.partner_landing_pages.page_id;


--
-- Name: partner_license_keys; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_license_keys (
    id integer NOT NULL,
    license_key character varying(20) NOT NULL,
    user_id integer,
    plan_id integer NOT NULL,
    billing_cycle character varying(10) DEFAULT 'monthly'::character varying,
    status character varying(20) DEFAULT 'unused'::character varying,
    max_devices integer DEFAULT 2,
    active_devices jsonb DEFAULT '[]'::jsonb,
    activated_at timestamp with time zone,
    expires_at timestamp with time zone,
    revoked_at timestamp with time zone,
    revoke_reason character varying(255),
    notes character varying(500),
    generated_by integer,
    batch_id character varying(50),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    tier character varying(10) DEFAULT 'free'::character varying
);


--
-- Name: partner_license_keys_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.partner_license_keys_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: partner_license_keys_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.partner_license_keys_id_seq OWNED BY public.partner_license_keys.id;


--
-- Name: partner_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_profiles (
    partner_id integer NOT NULL,
    user_id integer NOT NULL,
    nickname character varying(50) NOT NULL,
    display_name character varying(100) NOT NULL,
    description text,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    tier character varying(10) DEFAULT 'free'::character varying NOT NULL,
    subscription_starts_at timestamp with time zone,
    subscription_expires_at timestamp with time zone,
    auto_renew boolean DEFAULT true,
    shopee_affiliate_id character varying(255),
    lazada_affiliate_id character varying(255),
    tiktok_affiliate_id character varying(255),
    accesstrade_id character varying(255),
    theme_config jsonb DEFAULT '{"fontFamily": "Inter", "borderRadius": 8, "primaryColor": "#FF6B35", "secondaryColor": "#1e40af"}'::jsonb,
    logo_url character varying(500),
    favicon_url character varying(500),
    seo_title character varying(200),
    seo_description character varying(500),
    og_image_url character varying(500),
    floating_icons jsonb DEFAULT '[]'::jsonb,
    fanpage_url character varying(500),
    api_key_hash character varying(64),
    api_key_prefix character varying(16),
    api_key_created_at timestamp with time zone,
    api_key_last_used timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT partner_profiles_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'active'::character varying, 'suspended'::character varying, 'cancelled'::character varying])::text[]))),
    CONSTRAINT partner_profiles_tier_check CHECK (((tier)::text = ANY ((ARRAY['free'::character varying, 'pro'::character varying, 'ultra'::character varying])::text[])))
);


--
-- Name: partner_profiles_partner_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.partner_profiles_partner_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: partner_profiles_partner_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.partner_profiles_partner_id_seq OWNED BY public.partner_profiles.partner_id;


--
-- Name: partner_subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_subscriptions (
    subscription_id integer NOT NULL,
    partner_id integer NOT NULL,
    tier character varying(10) NOT NULL,
    amount bigint NOT NULL,
    payment_id integer,
    starts_at timestamp with time zone NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    status character varying(20) DEFAULT 'active'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT partner_subscriptions_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'expired'::character varying, 'cancelled'::character varying, 'refunded'::character varying])::text[])))
);


--
-- Name: partner_subscriptions_subscription_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.partner_subscriptions_subscription_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: partner_subscriptions_subscription_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.partner_subscriptions_subscription_id_seq OWNED BY public.partner_subscriptions.subscription_id;


--
-- Name: partner_voucher_usage; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_voucher_usage (
    id integer NOT NULL,
    voucher_id integer NOT NULL,
    partner_id integer NOT NULL,
    subscription_id integer,
    discount_amount numeric(10,2) NOT NULL,
    used_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: partner_voucher_usage_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.partner_voucher_usage_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: partner_voucher_usage_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.partner_voucher_usage_id_seq OWNED BY public.partner_voucher_usage.id;


--
-- Name: partner_vouchers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_vouchers (
    id integer NOT NULL,
    code character varying(50) NOT NULL,
    description text,
    discount_type character varying(20) DEFAULT 'percentage'::character varying NOT NULL,
    discount_value numeric(10,2) NOT NULL,
    applicable_tiers text[] DEFAULT '{pro,ultra}'::text[],
    max_uses integer,
    used_count integer DEFAULT 0 NOT NULL,
    min_amount numeric(10,2) DEFAULT 0,
    starts_at timestamp with time zone DEFAULT now(),
    expires_at timestamp with time zone,
    is_active boolean DEFAULT true NOT NULL,
    created_by integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: partner_vouchers_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.partner_vouchers_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: partner_vouchers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.partner_vouchers_id_seq OWNED BY public.partner_vouchers.id;


--
-- Name: payment_records; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payment_records (
    id integer NOT NULL,
    user_id integer,
    order_code character varying(50) NOT NULL,
    amount bigint NOT NULL,
    description character varying(500),
    payment_status character varying(50) DEFAULT 'PENDING'::character varying,
    transaction_code character varying(100),
    payos_data jsonb DEFAULT '{}'::jsonb,
    cancel_url character varying(500),
    return_url character varying(500),
    checkout_url character varying(500),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    paid_at timestamp without time zone,
    cancelled_at timestamp without time zone,
    payment_type character varying(50) DEFAULT 'NAP_TIEN'::character varying,
    reference_id integer,
    reference_type character varying(50),
    CONSTRAINT payment_records_payment_status_check CHECK (((payment_status)::text = ANY ((ARRAY['PENDING'::character varying, 'PAID'::character varying, 'CANCELLED'::character varying, 'FAILED'::character varying])::text[]))),
    CONSTRAINT payment_records_payment_type_check CHECK (((payment_type)::text = ANY ((ARRAY['NAP_TIEN'::character varying, 'MUA_XU'::character varying, 'DICH_VU'::character varying, 'PARTNER_SUB'::character varying])::text[])))
);


--
-- Name: TABLE payment_records; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.payment_records IS 'Lưu lịch sử giao dịch thanh toán qua PayOS';


--
-- Name: COLUMN payment_records.amount; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.payment_records.amount IS 'Số tiền thanh toán (VNĐ)';


--
-- Name: COLUMN payment_records.payment_status; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.payment_records.payment_status IS 'Trạng thái: PENDING, PAID, CANCELLED, FAILED';


--
-- Name: COLUMN payment_records.payment_type; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.payment_records.payment_type IS 'Loại thanh toán: NAP_TIEN, MUA_XU, DICH_VU';


--
-- Name: payment_records_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.payment_records_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: payment_records_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.payment_records_id_seq OWNED BY public.payment_records.id;


--
-- Name: platform_configs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.platform_configs (
    config_id integer NOT NULL,
    platform character varying(50) NOT NULL,
    display_name character varying(100) NOT NULL,
    is_active boolean DEFAULT true,
    api_key text,
    api_secret text,
    access_token text,
    refresh_token text,
    cookies jsonb,
    extra_config jsonb,
    commission_rate numeric(5,2) DEFAULT 0.00,
    cashback_rate numeric(5,2) DEFAULT 0.00,
    token_expires_at timestamp without time zone,
    cookie_expires_at timestamp without time zone,
    last_verified_at timestamp without time zone,
    verification_status character varying(20) DEFAULT 'pending'::character varying,
    error_message text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: TABLE platform_configs; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.platform_configs IS 'Stores platform credentials, cookies, and API configurations';


--
-- Name: COLUMN platform_configs.cookies; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.platform_configs.cookies IS 'Platform cookies stored as JSONB (SPC_EC, SPC_F, etc.)';


--
-- Name: COLUMN platform_configs.extra_config; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.platform_configs.extra_config IS 'Additional platform-specific configuration';


--
-- Name: COLUMN platform_configs.verification_status; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.platform_configs.verification_status IS 'Status: pending, verified, failed, expired';


--
-- Name: platform_configs_config_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.platform_configs_config_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: platform_configs_config_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.platform_configs_config_id_seq OWNED BY public.platform_configs.config_id;


--
-- Name: poll_options; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.poll_options (
    id integer NOT NULL,
    poll_id integer NOT NULL,
    option_text character varying(255) NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE poll_options; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.poll_options IS 'Các option cho poll';


--
-- Name: poll_options_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.poll_options_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: poll_options_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.poll_options_id_seq OWNED BY public.poll_options.id;


--
-- Name: poll_votes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.poll_votes (
    id integer NOT NULL,
    poll_id integer NOT NULL,
    option_id integer NOT NULL,
    user_id integer NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE poll_votes; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.poll_votes IS 'Vote của users cho poll';


--
-- Name: poll_votes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.poll_votes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: poll_votes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.poll_votes_id_seq OWNED BY public.poll_votes.id;


--
-- Name: polls; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.polls (
    id integer NOT NULL,
    post_id integer NOT NULL,
    question text NOT NULL,
    expires_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE polls; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.polls IS 'Bảng lưu thông tin poll (liên kết 1:1 với posts)';


--
-- Name: polls_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.polls_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: polls_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.polls_id_seq OWNED BY public.polls.id;


--
-- Name: post_comments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.post_comments (
    id integer NOT NULL,
    post_id integer NOT NULL,
    user_id integer NOT NULL,
    parent_id integer,
    content text NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE post_comments; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.post_comments IS 'Comment của users cho post (support nested)';


--
-- Name: post_comments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.post_comments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: post_comments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.post_comments_id_seq OWNED BY public.post_comments.id;


--
-- Name: post_likes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.post_likes (
    id integer NOT NULL,
    post_id integer NOT NULL,
    user_id integer NOT NULL,
    created_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE post_likes; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.post_likes IS 'Like của users cho post';


--
-- Name: post_likes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.post_likes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: post_likes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.post_likes_id_seq OWNED BY public.post_likes.id;


--
-- Name: post_media; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.post_media (
    id integer NOT NULL,
    post_id integer NOT NULL,
    type character varying(20) DEFAULT 'image'::character varying NOT NULL,
    url text NOT NULL,
    provider character varying(30),
    sort_order integer DEFAULT 0 NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: post_media_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.post_media_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: post_media_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.post_media_id_seq OWNED BY public.post_media.id;


--
-- Name: posts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.posts (
    id integer NOT NULL,
    user_id integer NOT NULL,
    content text,
    image_url text,
    video_url text,
    post_type character varying(20) NOT NULL,
    is_published boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    is_pinned boolean DEFAULT false,
    tags jsonb DEFAULT '[]'::jsonb,
    share_payload_url text,
    share_page_url text,
    share_generated_at timestamp without time zone,
    source character varying(50),
    product_name text,
    product_key character varying(180)
);


--
-- Name: TABLE posts; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.posts IS 'Bảng lưu bài đăng từ employee/bot';


--
-- Name: posts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.posts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: posts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.posts_id_seq OWNED BY public.posts.id;


--
-- Name: price_alerts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.price_alerts (
    id integer NOT NULL,
    user_id integer NOT NULL,
    product_price_history_id integer,
    platform character varying(50) DEFAULT 'shopee'::character varying NOT NULL,
    product_url text NOT NULL,
    product_name character varying(500),
    product_image text,
    current_price_at_creation numeric(15,2) DEFAULT 0 NOT NULL,
    target_price numeric(15,2) NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    is_triggered boolean DEFAULT false NOT NULL,
    triggered_price numeric(15,2),
    triggered_at timestamp without time zone,
    notification_sent boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE price_alerts; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.price_alerts IS 'User price drop alerts for tracked products';


--
-- Name: COLUMN price_alerts.target_price; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.price_alerts.target_price IS 'User-defined target price to trigger alert';


--
-- Name: COLUMN price_alerts.is_triggered; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.price_alerts.is_triggered IS 'Whether the alert has been triggered (price reached target)';


--
-- Name: price_alerts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.price_alerts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: price_alerts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.price_alerts_id_seq OWNED BY public.price_alerts.id;


--
-- Name: product_price_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_price_history (
    id integer NOT NULL,
    platform character varying(50) DEFAULT 'shopee'::character varying NOT NULL,
    shop_id bigint,
    item_id bigint,
    product_name character varying(500),
    product_url text,
    product_image text,
    current_price numeric(15,2) DEFAULT 0 NOT NULL,
    original_price numeric(15,2),
    lowest_price numeric(15,2),
    highest_price numeric(15,2),
    price_data jsonb DEFAULT '[]'::jsonb,
    shop_location character varying(100),
    rating numeric(3,2),
    sold integer DEFAULT 0,
    lookup_count integer DEFAULT 1,
    last_checked_at timestamp without time zone DEFAULT now(),
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE product_price_history; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.product_price_history IS 'Cached product price history from external APIs';


--
-- Name: COLUMN product_price_history.price_data; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.product_price_history.price_data IS 'JSON array of {ts: timestamp, price: number} snapshots';


--
-- Name: COLUMN product_price_history.lookup_count; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.product_price_history.lookup_count IS 'Number of times this product was queried';


--
-- Name: product_price_history_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.product_price_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: product_price_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.product_price_history_id_seq OWNED BY public.product_price_history.id;


--
-- Name: rank_configs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rank_configs (
    id integer NOT NULL,
    code character varying(50) NOT NULL,
    name character varying(100) NOT NULL,
    name_vi character varying(100) NOT NULL,
    min_orders integer DEFAULT 0,
    cashback_min_percent numeric(5,2) DEFAULT 18.00,
    cashback_max_percent numeric(5,2) DEFAULT 28.00,
    cashback_weight_low numeric(5,2) DEFAULT 18.00,
    cashback_weight_high numeric(5,2) DEFAULT 23.00,
    weight_factor numeric(3,2) DEFAULT 0.70,
    badge_color character varying(20) DEFAULT '#A0522D'::character varying,
    badge_icon character varying(10) DEFAULT '🟤'::character varying,
    avg_cashback numeric(5,2) DEFAULT 20.00,
    company_retention numeric(5,2) DEFAULT 80.00,
    cashback_bonus numeric(5,2) DEFAULT 0.00,
    is_active boolean DEFAULT true,
    sort_order integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    color_hex character varying(20) DEFAULT '#A0522D'::character varying,
    daily_withdrawal_limit numeric(12,2) DEFAULT 0,
    monthly_withdrawal_limit numeric(12,2) DEFAULT 0,
    max_withdrawal_per_request numeric(12,2) DEFAULT 0
);


--
-- Name: COLUMN rank_configs.daily_withdrawal_limit; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.rank_configs.daily_withdrawal_limit IS 'Max VNĐ per day (0 = unlimited)';


--
-- Name: COLUMN rank_configs.monthly_withdrawal_limit; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.rank_configs.monthly_withdrawal_limit IS 'Max VNĐ per month (0 = unlimited)';


--
-- Name: COLUMN rank_configs.max_withdrawal_per_request; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.rank_configs.max_withdrawal_per_request IS 'Max VNĐ per single request (0 = use global default)';


--
-- Name: rank_configs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.rank_configs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: rank_configs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.rank_configs_id_seq OWNED BY public.rank_configs.id;


--
-- Name: referral_earnings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.referral_earnings (
    referral_earning_id integer NOT NULL,
    referrer_id integer NOT NULL,
    referred_user_id integer NOT NULL,
    bonus_amount numeric(10,2) NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying,
    earned_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    paid_at timestamp without time zone,
    transaction_id integer,
    source_cashback_amount numeric(10,2),
    commission_rate numeric(5,2) DEFAULT 5.00,
    CONSTRAINT referral_earnings_status_check CHECK (((status)::text = ANY (ARRAY[('pending'::character varying)::text, ('paid'::character varying)::text])))
);


--
-- Name: COLUMN referral_earnings.transaction_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.referral_earnings.transaction_id IS 'Reference to the cashback transaction that generated this referral earning';


--
-- Name: COLUMN referral_earnings.source_cashback_amount; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.referral_earnings.source_cashback_amount IS 'The cashback amount received by referred user that this earning is based on';


--
-- Name: COLUMN referral_earnings.commission_rate; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.referral_earnings.commission_rate IS 'The commission rate (%) applied to source_cashback_amount';


--
-- Name: referral_earnings_referral_earning_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.referral_earnings_referral_earning_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: referral_earnings_referral_earning_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.referral_earnings_referral_earning_id_seq OWNED BY public.referral_earnings.referral_earning_id;


--
-- Name: referral_tiers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.referral_tiers (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    min_referrals integer DEFAULT 0 NOT NULL,
    min_total_earnings numeric(12,2) DEFAULT 0,
    commission_rate numeric(5,2) DEFAULT 5.00 NOT NULL,
    bonus_xu integer DEFAULT 0 NOT NULL,
    validity_days integer DEFAULT 30 NOT NULL,
    icon character varying(50),
    color character varying(20),
    sort_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE referral_tiers; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.referral_tiers IS 'Cấp bậc giới thiệu — commission rate theo hiệu suất';


--
-- Name: COLUMN referral_tiers.commission_rate; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.referral_tiers.commission_rate IS '% hoa hồng từ cashback người được giới thiệu';


--
-- Name: COLUMN referral_tiers.validity_days; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.referral_tiers.validity_days IS 'Số ngày referral earning có hiệu lực từ khi người mới đăng ký';


--
-- Name: referral_tiers_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.referral_tiers_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: referral_tiers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.referral_tiers_id_seq OWNED BY public.referral_tiers.id;


--
-- Name: reward_redemptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reward_redemptions (
    id integer NOT NULL,
    user_id integer NOT NULL,
    reward_id integer NOT NULL,
    coin_spent bigint NOT NULL,
    vnd_value numeric(12,2) NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    voucher_code character varying(100),
    voucher_expires_at timestamp without time zone,
    note text,
    admin_note text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    delivered_at timestamp without time zone,
    CONSTRAINT reward_redemptions_status_check CHECK (((status)::text = ANY (ARRAY[('pending'::character varying)::text, ('processing'::character varying)::text, ('delivered'::character varying)::text, ('cancelled'::character varying)::text, ('expired'::character varying)::text])))
);


--
-- Name: reward_redemptions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.reward_redemptions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: reward_redemptions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.reward_redemptions_id_seq OWNED BY public.reward_redemptions.id;


--
-- Name: rewards; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rewards (
    id integer NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    image_url character varying(500),
    type character varying(30) NOT NULL,
    vnd_value numeric(12,2) NOT NULL,
    coin_cost bigint NOT NULL,
    stock integer DEFAULT '-1'::integer,
    redeemed_count integer DEFAULT 0,
    limit_per_user integer,
    valid_from timestamp without time zone DEFAULT now(),
    valid_until timestamp without time zone,
    is_active boolean DEFAULT true,
    is_featured boolean DEFAULT false,
    sort_order integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    CONSTRAINT rewards_type_check CHECK (((type)::text = ANY (ARRAY[('voucher_shopee'::character varying)::text, ('voucher_lazada'::character varying)::text, ('voucher_tiki'::character varying)::text, ('voucher_grab'::character varying)::text, ('phone_card'::character varying)::text, ('gift'::character varying)::text, ('lucky_draw'::character varying)::text])))
);


--
-- Name: rewards_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.rewards_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: rewards_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.rewards_id_seq OWNED BY public.rewards.id;


--
-- Name: saved_products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.saved_products (
    id integer NOT NULL,
    user_id integer NOT NULL,
    name character varying(255),
    platform character varying(50) NOT NULL,
    product_url text NOT NULL,
    affiliate_url text,
    short_url character varying(500),
    image_url text,
    price numeric(15,2),
    shop_name character varying(255),
    product_id character varying(100),
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: saved_products_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.saved_products_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: saved_products_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.saved_products_id_seq OWNED BY public.saved_products.id;


--
-- Name: security_alerts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.security_alerts (
    id integer NOT NULL,
    alert_type character varying(50) NOT NULL,
    severity character varying(20) NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    metadata jsonb DEFAULT '{}'::jsonb,
    is_read boolean DEFAULT false,
    is_resolved boolean DEFAULT false,
    resolved_by integer,
    resolved_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: security_alerts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.security_alerts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: security_alerts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.security_alerts_id_seq OWNED BY public.security_alerts.id;


--
-- Name: security_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.security_events (
    id integer NOT NULL,
    event_type character varying(50) NOT NULL,
    severity character varying(20) DEFAULT 'medium'::character varying,
    user_id integer,
    ip_address character varying(45),
    user_agent text,
    details jsonb DEFAULT '{}'::jsonb,
    action_taken character varying(100),
    resolved boolean DEFAULT false,
    resolved_at timestamp without time zone,
    resolved_by integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: security_events_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.security_events_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: security_events_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.security_events_id_seq OWNED BY public.security_events.id;


--
-- Name: share_deal_conversions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.share_deal_conversions (
    id integer NOT NULL,
    share_deal_id integer NOT NULL,
    checkout_id character varying(50),
    order_id character varying(50),
    order_sn character varying(50),
    order_platform character varying(20) DEFAULT 'shopee'::character varying NOT NULL,
    order_item_id bigint,
    order_shop_id bigint,
    order_model_id bigint,
    item_name character varying(500),
    item_price numeric(15,2),
    actual_amount numeric(15,2),
    quantity integer DEFAULT 1,
    item_commission numeric(15,2),
    buyer_user_id integer,
    buyer_cashback_vnd numeric(15,2),
    sharer_bonus_vnd numeric(15,2),
    sharer_bonus_xu integer,
    bonus_rate numeric(5,2) DEFAULT 10.00,
    fraud_score integer DEFAULT 0,
    fraud_flags text[],
    fraud_details jsonb,
    matched_click_id integer,
    click_ip character varying(45),
    click_country character varying(5),
    click_city character varying(100),
    click_ua text,
    click_time timestamp without time zone,
    status character varying(20) DEFAULT 'pending'::character varying,
    status_reason text,
    reviewed_by integer,
    reviewed_at timestamp without time zone,
    order_time timestamp without time zone,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    click_fingerprint character varying(50),
    click_fp_confidence integer DEFAULT 0
);


--
-- Name: TABLE share_deal_conversions; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.share_deal_conversions IS 'Successful conversions from share links with fraud check';


--
-- Name: COLUMN share_deal_conversions.fraud_score; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.share_deal_conversions.fraud_score IS '0-100 score, >=70 auto-reject, 40-69 flag for review';


--
-- Name: COLUMN share_deal_conversions.fraud_flags; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.share_deal_conversions.fraud_flags IS 'Array of detected fraud signals';


--
-- Name: share_deal_conversions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.share_deal_conversions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: share_deal_conversions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.share_deal_conversions_id_seq OWNED BY public.share_deal_conversions.id;


--
-- Name: share_deal_leaderboard; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.share_deal_leaderboard (
    id integer NOT NULL,
    user_id integer NOT NULL,
    period_month character varying(7) NOT NULL,
    total_shares integer DEFAULT 0,
    total_clicks integer DEFAULT 0,
    total_conversions integer DEFAULT 0,
    total_bonus_vnd numeric(15,2) DEFAULT 0,
    total_bonus_xu integer DEFAULT 0,
    rank_position integer,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    reward_xu integer DEFAULT 0,
    reward_distributed_at timestamp with time zone
);


--
-- Name: TABLE share_deal_leaderboard; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.share_deal_leaderboard IS 'Monthly leaderboard for share deal earnings';


--
-- Name: COLUMN share_deal_leaderboard.reward_xu; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.share_deal_leaderboard.reward_xu IS 'Xu bonus rewarded for ranking position (Top 1: 50000, Top 2: 30000, etc.)';


--
-- Name: COLUMN share_deal_leaderboard.reward_distributed_at; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.share_deal_leaderboard.reward_distributed_at IS 'Timestamp when the reward was distributed (null = not yet distributed)';


--
-- Name: share_deal_leaderboard_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.share_deal_leaderboard_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: share_deal_leaderboard_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.share_deal_leaderboard_id_seq OWNED BY public.share_deal_leaderboard.id;


--
-- Name: share_deals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.share_deals (
    id integer NOT NULL,
    sharer_user_id integer NOT NULL,
    share_code character varying(20) NOT NULL,
    short_url_id integer,
    short_code character varying(10),
    original_url text NOT NULL,
    platform character varying(20) DEFAULT 'shopee'::character varying,
    shop_id bigint,
    item_id bigint,
    model_id bigint,
    sharer_ip character varying(45),
    sharer_country character varying(5),
    sharer_city character varying(100),
    sharer_ua text,
    click_count integer DEFAULT 0,
    conversion_count integer DEFAULT 0,
    total_bonus_vnd numeric(15,2) DEFAULT 0,
    total_bonus_xu integer DEFAULT 0,
    status character varying(20) DEFAULT 'active'::character varying,
    expires_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    sharer_fingerprint character varying(50),
    sharer_fp_confidence integer DEFAULT 0
);


--
-- Name: TABLE share_deals; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.share_deals IS 'Share Deal links created by users for earning bonus';


--
-- Name: COLUMN share_deals.share_code; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.share_deals.share_code IS 'Unique code for tracking (stored in Shopee subId3)';


--
-- Name: COLUMN share_deals.sharer_ip; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.share_deals.sharer_ip IS 'IP of sharer when creating link (from cf-connecting-ip)';


--
-- Name: share_deals_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.share_deals_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: share_deals_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.share_deals_id_seq OWNED BY public.share_deals.id;


--
-- Name: shopee_configs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shopee_configs (
    id integer NOT NULL,
    region character varying(50) NOT NULL,
    "displayName" character varying(100) NOT NULL,
    "integrationMethod" character varying(50) DEFAULT 'cookie'::character varying,
    cookies text,
    "appId" character varying(255),
    "appSecret" character varying(255),
    "accessToken" text,
    "refreshToken" text,
    "tokenExpiresAt" timestamp without time zone,
    "affiliateId" character varying(255),
    "categoryRates" jsonb,
    "apiBaseUrl" character varying(255) DEFAULT 'https://partner.shopeemobile.com'::character varying,
    "autoSyncEnabled" boolean DEFAULT false,
    "syncIntervalMinutes" integer DEFAULT 30,
    "lastSyncAt" timestamp without time zone,
    "lastSyncStatus" character varying(50),
    "lastSyncError" text,
    "isActive" boolean DEFAULT true,
    "verificationStatus" character varying(50) DEFAULT 'pending'::character varying,
    "verifiedAt" timestamp without time zone,
    "createdAt" timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    "affiliateBaseUrl" character varying(255) DEFAULT 'https://affiliate.shopee.vn'::character varying,
    "cashbackMinPercentage" numeric(5,2) DEFAULT 40,
    "cashbackMaxPercentage" numeric(5,2) DEFAULT 70,
    "cashbackWeightFactor" numeric(3,2) DEFAULT 0.70
);


--
-- Name: TABLE shopee_configs; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.shopee_configs IS 'Shopee affiliate platform configurations';


--
-- Name: shopee_configs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.shopee_configs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: shopee_configs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.shopee_configs_id_seq OWNED BY public.shopee_configs.id;


--
-- Name: shopee_lb_daily_summary; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shopee_lb_daily_summary (
    id integer NOT NULL,
    summary_date date NOT NULL,
    leaderboard_type character varying(50) NOT NULL,
    time_window character varying(50) NOT NULL,
    channel character varying(50) DEFAULT 'All'::character varying,
    category_id character varying(20),
    total_products integer,
    total_sold bigint,
    avg_price bigint,
    median_price bigint,
    avg_rating numeric(4,2),
    avg_commission_seller numeric(5,2),
    avg_commission_default numeric(5,2),
    avg_discount numeric(5,2),
    official_shop_count integer DEFAULT 0,
    verified_shop_count integer DEFAULT 0,
    flash_sale_count integer DEFAULT 0,
    free_shipping_count integer DEFAULT 0,
    video_count integer DEFAULT 0,
    voucher_count integer DEFAULT 0,
    free_sample_count integer DEFAULT 0,
    top_item_id character varying(30),
    top_item_name text,
    top_item_sold integer,
    commission_distribution jsonb,
    price_distribution jsonb,
    location_distribution jsonb,
    discount_distribution jsonb,
    new_products_count integer DEFAULT 0,
    removed_products_count integer DEFAULT 0,
    snapshot_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: shopee_lb_daily_summary_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.shopee_lb_daily_summary_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: shopee_lb_daily_summary_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.shopee_lb_daily_summary_id_seq OWNED BY public.shopee_lb_daily_summary.id;


--
-- Name: shopee_lb_product_tracking; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shopee_lb_product_tracking (
    id integer NOT NULL,
    item_id character varying(30) NOT NULL,
    shop_id character varying(30) NOT NULL,
    name text,
    brand character varying(200),
    current_price bigint,
    lowest_price bigint,
    highest_price bigint,
    price_history jsonb DEFAULT '[]'::jsonb,
    current_sold_period integer DEFAULT 0,
    max_sold_period integer DEFAULT 0,
    sold_history jsonb DEFAULT '[]'::jsonb,
    current_commission character varying(20),
    commission_history jsonb DEFAULT '[]'::jsonb,
    best_rank integer,
    rank_history jsonb DEFAULT '[]'::jsonb,
    total_appearances integer DEFAULT 0,
    appearances_best_selling integer DEFAULT 0,
    appearances_trending integer DEFAULT 0,
    streak_days integer DEFAULT 0,
    first_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    last_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: shopee_lb_product_tracking_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.shopee_lb_product_tracking_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: shopee_lb_product_tracking_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.shopee_lb_product_tracking_id_seq OWNED BY public.shopee_lb_product_tracking.id;


--
-- Name: shopee_lb_products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shopee_lb_products (
    id bigint NOT NULL,
    snapshot_id uuid NOT NULL,
    item_id character varying(30) NOT NULL,
    shop_id character varying(30) NOT NULL,
    rank_position integer NOT NULL,
    name text NOT NULL,
    brand character varying(200),
    category_id character varying(20),
    image_url text,
    product_link text,
    affiliate_link text,
    price bigint,
    price_min bigint,
    price_max bigint,
    price_original bigint,
    discount_percent integer DEFAULT 0,
    sold_period integer DEFAULT 0,
    sold_historical integer DEFAULT 0,
    sold_historical_text character varying(20),
    commission_seller character varying(20),
    commission_seller_pct numeric(5,2),
    commission_default character varying(20),
    commission_default_pct numeric(5,2),
    commission_max character varying(20),
    commission_campaign_rate character varying(20),
    commission_campaign_higher boolean DEFAULT false,
    commission_protected boolean DEFAULT false,
    commission_protected_until bigint,
    commission_decreasing boolean DEFAULT false,
    commission_decreasing_to character varying(20),
    rating_star numeric(4,2),
    rating_total integer DEFAULT 0,
    rating_1star integer DEFAULT 0,
    rating_2star integer DEFAULT 0,
    rating_3star integer DEFAULT 0,
    rating_4star integer DEFAULT 0,
    rating_5star integer DEFAULT 0,
    rating_with_image integer DEFAULT 0,
    rating_with_text integer DEFAULT 0,
    stock integer DEFAULT 0,
    variant_count integer DEFAULT 0,
    shop_name character varying(200),
    shop_rating numeric(4,2),
    shop_location character varying(100),
    shop_is_official boolean DEFAULT false,
    shop_is_verified boolean DEFAULT false,
    is_free_sample boolean DEFAULT false,
    is_flash_sale boolean DEFAULT false,
    has_free_shipping boolean DEFAULT false,
    has_video boolean DEFAULT false,
    has_cod boolean DEFAULT false,
    has_voucher boolean DEFAULT false,
    voucher_code character varying(50),
    voucher_label character varying(100),
    has_bundle_deal boolean DEFAULT false,
    bundle_deal_label character varying(200),
    has_addon_deal boolean DEFAULT false,
    addon_deal_label character varying(200),
    product_created_at bigint,
    product_age_days integer,
    liked_count integer DEFAULT 0,
    comment_count integer DEFAULT 0,
    est_revenue bigint DEFAULT 0,
    raw_offer jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: shopee_lb_products_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.shopee_lb_products_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: shopee_lb_products_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.shopee_lb_products_id_seq OWNED BY public.shopee_lb_products.id;


--
-- Name: shopee_lb_shops; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shopee_lb_shops (
    id integer NOT NULL,
    shop_id character varying(30) NOT NULL,
    shop_name character varying(200),
    shop_location character varying(100),
    is_official boolean DEFAULT false,
    is_verified boolean DEFAULT false,
    total_appearances integer DEFAULT 0,
    total_products_seen integer DEFAULT 0,
    avg_rating numeric(4,2),
    last_rating numeric(4,2),
    first_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    last_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: shopee_lb_shops_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.shopee_lb_shops_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: shopee_lb_shops_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.shopee_lb_shops_id_seq OWNED BY public.shopee_lb_shops.id;


--
-- Name: shopee_lb_snapshots; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shopee_lb_snapshots (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    leaderboard_type character varying(50) NOT NULL,
    time_window character varying(50) NOT NULL,
    channel character varying(50) DEFAULT 'All'::character varying NOT NULL,
    category_id character varying(20),
    category_name character varying(100),
    total_offers integer NOT NULL,
    raw_response jsonb,
    analytics jsonb,
    source character varying(50) DEFAULT 'chrome_extension_admin'::character varying,
    submitted_by integer,
    crawled_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: shopee_orders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shopee_orders (
    id integer NOT NULL,
    user_id integer,
    region character varying(50) NOT NULL,
    order_id character varying(255) NOT NULL,
    item_id character varying(255),
    item_name character varying(500),
    shop_id character varying(255),
    shop_name character varying(255),
    order_amount numeric(15,2) DEFAULT 0,
    commission_rate numeric(5,2) DEFAULT 0,
    estimated_commission numeric(15,2) DEFAULT 0,
    final_commission numeric(15,2) DEFAULT 0,
    cashback_amount numeric(15,2) DEFAULT 0,
    shopee_status character varying(50) DEFAULT 'pending'::character varying,
    internal_status character varying(50) DEFAULT 'pending'::character varying,
    order_time timestamp without time zone,
    confirmed_time timestamp without time zone,
    settled_time timestamp without time zone,
    click_id character varying(255),
    sub_id character varying(255),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    sub_id1 character varying(100),
    sub_id2 character varying(100),
    utm_content character varying(255),
    sub_id3 character varying(100),
    coins_credited boolean DEFAULT false,
    coins_credited_at timestamp without time zone,
    order_sn character varying(100),
    tracking_id character varying(100),
    quantity integer DEFAULT 1,
    item_price numeric(15,2) DEFAULT 0,
    currency character varying(10) DEFAULT 'VND'::character varying,
    actual_commission numeric(15,2) DEFAULT 0,
    cashback_rate numeric(5,2) DEFAULT 0,
    completed_time timestamp without time zone,
    approved_time timestamp without time zone,
    category_id character varying(100),
    category_name character varying(255),
    transaction_id integer,
    raw_data jsonb,
    synced_at timestamp without time zone,
    model_id character varying(100)
);


--
-- Name: TABLE shopee_orders; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.shopee_orders IS 'Orders tracked from Shopee affiliate';


--
-- Name: COLUMN shopee_orders.sub_id1; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.shopee_orders.sub_id1 IS 'Platform identifier (e.g., TienVe)';


--
-- Name: COLUMN shopee_orders.sub_id2; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.shopee_orders.sub_id2 IS 'User ref code for tracking';


--
-- Name: COLUMN shopee_orders.utm_content; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.shopee_orders.utm_content IS 'Raw utm_content from Shopee API (subId1----subId2)';


--
-- Name: COLUMN shopee_orders.sub_id3; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.shopee_orders.sub_id3 IS 'Share code for Share Deal feature (from utm_content)';


--
-- Name: COLUMN shopee_orders.coins_credited; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.shopee_orders.coins_credited IS 'Whether coins have been credited to user for this order';


--
-- Name: COLUMN shopee_orders.coins_credited_at; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.shopee_orders.coins_credited_at IS 'Timestamp when coins were credited';


--
-- Name: COLUMN shopee_orders.order_sn; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.shopee_orders.order_sn IS 'Shopee Order Serial Number (VD: 260202KBCV2QCM)';


--
-- Name: COLUMN shopee_orders.tracking_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.shopee_orders.tracking_id IS 'Click tracking ID';


--
-- Name: COLUMN shopee_orders.cashback_rate; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.shopee_orders.cashback_rate IS 'Phần trăm cashback cho user (weighted random theo rank)';


--
-- Name: COLUMN shopee_orders.raw_data; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.shopee_orders.raw_data IS 'Raw data từ Shopee Affiliate API response';


--
-- Name: COLUMN shopee_orders.synced_at; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.shopee_orders.synced_at IS 'Lần cuối sync từ Shopee API';


--
-- Name: COLUMN shopee_orders.model_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.shopee_orders.model_id IS 'Product model/variant ID from Shopee (different sizes/colors of same item)';


--
-- Name: shopee_orders_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.shopee_orders_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: shopee_orders_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.shopee_orders_id_seq OWNED BY public.shopee_orders.id;


--
-- Name: shortened_urls; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shortened_urls (
    url_id integer NOT NULL,
    user_id integer NOT NULL,
    short_code character varying(10) NOT NULL,
    original_url text NOT NULL,
    title character varying(255),
    click_count integer DEFAULT 0,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    last_clicked_at timestamp without time zone
);


--
-- Name: TABLE shortened_urls; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.shortened_urls IS 'Bảng lưu trữ URL rút gọn';


--
-- Name: COLUMN shortened_urls.short_code; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.shortened_urls.short_code IS '7-character Base62 encoded unique identifier';


--
-- Name: COLUMN shortened_urls.click_count; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.shortened_urls.click_count IS 'Total click count, auto-updated by trigger';


--
-- Name: shortened_urls_url_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.shortened_urls_url_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: shortened_urls_url_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.shortened_urls_url_id_seq OWNED BY public.shortened_urls.url_id;


--
-- Name: social_channels; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.social_channels (
    id integer NOT NULL,
    name character varying(200) NOT NULL,
    description text,
    url character varying(500) NOT NULL,
    platform character varying(50) DEFAULT 'telegram'::character varying NOT NULL,
    icon character varying(50) DEFAULT '📢'::character varying,
    members character varying(50),
    badge character varying(100),
    is_featured boolean DEFAULT false,
    is_active boolean DEFAULT true,
    sort_order integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: social_channels_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.social_channels_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: social_channels_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.social_channels_id_seq OWNED BY public.social_channels.id;


--
-- Name: staff_permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.staff_permissions (
    permission_id integer NOT NULL,
    user_id integer NOT NULL,
    module character varying(50) NOT NULL,
    can_read boolean DEFAULT true,
    can_create boolean DEFAULT false,
    can_update boolean DEFAULT false,
    can_delete boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: TABLE staff_permissions; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.staff_permissions IS 'Fine-grained permissions for staff members';


--
-- Name: COLUMN staff_permissions.module; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.staff_permissions.module IS 'Module names: cms_posts, cms_careers, cms_contacts, cms_partnerships, cms_faqs, social_feed, chat_zones';


--
-- Name: staff_permissions_permission_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.staff_permissions_permission_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: staff_permissions_permission_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.staff_permissions_permission_id_seq OWNED BY public.staff_permissions.permission_id;


--
-- Name: support_ticket_replies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.support_ticket_replies (
    id integer NOT NULL,
    ticket_id integer NOT NULL,
    user_id integer NOT NULL,
    message text NOT NULL,
    is_staff boolean DEFAULT false NOT NULL,
    is_internal_note boolean DEFAULT false NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    attachments jsonb DEFAULT '[]'::jsonb
);


--
-- Name: TABLE support_ticket_replies; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.support_ticket_replies IS 'Messages in support ticket thread';


--
-- Name: COLUMN support_ticket_replies.is_staff; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.support_ticket_replies.is_staff IS 'True if reply is from staff/admin';


--
-- Name: COLUMN support_ticket_replies.is_internal_note; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.support_ticket_replies.is_internal_note IS 'True if only visible to staff';


--
-- Name: support_ticket_replies_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.support_ticket_replies_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: support_ticket_replies_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.support_ticket_replies_id_seq OWNED BY public.support_ticket_replies.id;


--
-- Name: support_tickets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.support_tickets (
    id integer NOT NULL,
    user_id integer NOT NULL,
    ticket_number character varying(20) NOT NULL,
    subject character varying(200) NOT NULL,
    category character varying(50) DEFAULT 'general'::character varying NOT NULL,
    priority character varying(20) DEFAULT 'normal'::character varying NOT NULL,
    status character varying(20) DEFAULT 'open'::character varying NOT NULL,
    related_type character varying(50),
    related_id integer,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now(),
    closed_at timestamp without time zone,
    assigned_to integer,
    attachments jsonb DEFAULT '[]'::jsonb
);


--
-- Name: TABLE support_tickets; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.support_tickets IS 'User support tickets with status tracking';


--
-- Name: COLUMN support_tickets.ticket_number; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.support_tickets.ticket_number IS 'Human-readable ticket ID (TV-XXXXXX)';


--
-- Name: COLUMN support_tickets.category; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.support_tickets.category IS 'general, cashback, withdrawal, account, technical, other';


--
-- Name: COLUMN support_tickets.priority; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.support_tickets.priority IS 'low, normal, high, urgent';


--
-- Name: COLUMN support_tickets.status; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.support_tickets.status IS 'open, in_progress, waiting_user, resolved, closed';


--
-- Name: COLUMN support_tickets.related_type; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.support_tickets.related_type IS 'Optional link to cashback/withdrawal/order_claim';


--
-- Name: support_tickets_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.support_tickets_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: support_tickets_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.support_tickets_id_seq OWNED BY public.support_tickets.id;


--
-- Name: telegram_link_codes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.telegram_link_codes (
    id integer NOT NULL,
    telegram_user_id character varying(255) NOT NULL,
    code character varying(20),
    is_used boolean DEFAULT false,
    expires_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now(),
    chat_id bigint,
    token character varying(64)
);


--
-- Name: TABLE telegram_link_codes; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.telegram_link_codes IS 'Bảng lưu mã liên kết Telegram tạm thời';


--
-- Name: COLUMN telegram_link_codes.chat_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.telegram_link_codes.chat_id IS 'Telegram chat ID để gửi thông báo khi liên kết thành công';


--
-- Name: telegram_link_codes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.telegram_link_codes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: telegram_link_codes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.telegram_link_codes_id_seq OWNED BY public.telegram_link_codes.id;


--
-- Name: telegram_ops_draft_media; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.telegram_ops_draft_media (
    id integer NOT NULL,
    draft_id integer NOT NULL,
    telegram_file_id character varying(255) NOT NULL,
    url text NOT NULL,
    delete_url text,
    provider character varying(30) DEFAULT 'imgbb'::character varying NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    mime_type character varying(80),
    size integer,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: telegram_ops_draft_media_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.telegram_ops_draft_media_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: telegram_ops_draft_media_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.telegram_ops_draft_media_id_seq OWNED BY public.telegram_ops_draft_media.id;


--
-- Name: telegram_ops_drafts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.telegram_ops_drafts (
    id integer NOT NULL,
    kind character varying(30) NOT NULL,
    status character varying(30) DEFAULT 'composing'::character varying NOT NULL,
    step character varying(40),
    created_by_staff_user_id integer NOT NULL,
    telegram_user_id character varying(32) NOT NULL,
    telegram_chat_id character varying(32) NOT NULL,
    telegram_message_id integer,
    title character varying(500),
    content text,
    announcement_type character varying(20),
    icon character varying(10),
    is_pinned boolean DEFAULT false NOT NULL,
    published_post_id integer,
    published_announcement_id integer,
    push_notification_id character varying(80),
    expires_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: telegram_ops_drafts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.telegram_ops_drafts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: telegram_ops_drafts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.telegram_ops_drafts_id_seq OWNED BY public.telegram_ops_drafts.id;


--
-- Name: telegram_ops_staff_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.telegram_ops_staff_links (
    id integer NOT NULL,
    telegram_user_id character varying(32) NOT NULL,
    telegram_username character varying(120),
    staff_user_id integer NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_by_admin_id integer,
    last_seen_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: telegram_ops_staff_links_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.telegram_ops_staff_links_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: telegram_ops_staff_links_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.telegram_ops_staff_links_id_seq OWNED BY public.telegram_ops_staff_links.id;


--
-- Name: url_click_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.url_click_logs (
    log_id integer NOT NULL,
    url_id integer NOT NULL,
    ip_address character varying(45),
    user_agent text,
    referrer text,
    country_code character varying(5),
    city character varying(100),
    device_type character varying(20),
    browser character varying(50),
    os character varying(50),
    clicked_at timestamp without time zone DEFAULT now(),
    latitude numeric(10,7),
    longitude numeric(10,7),
    device_fingerprint character varying(50),
    fingerprint_confidence integer DEFAULT 0,
    clicker_user_id integer
);


--
-- Name: TABLE url_click_logs; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.url_click_logs IS 'Bảng log click vào URL rút gọn';


--
-- Name: url_click_logs_log_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.url_click_logs_log_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: url_click_logs_log_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.url_click_logs_log_id_seq OWNED BY public.url_click_logs.log_id;


--
-- Name: user_blocks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_blocks (
    block_id integer NOT NULL,
    blocker_user_id integer NOT NULL,
    blocked_user_id integer NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_user_blocks_not_self CHECK ((blocker_user_id <> blocked_user_id))
);


--
-- Name: user_blocks_block_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.user_blocks_block_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_blocks_block_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.user_blocks_block_id_seq OWNED BY public.user_blocks.block_id;


--
-- Name: user_devices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_devices (
    id integer NOT NULL,
    user_id integer NOT NULL,
    device_id character varying(255) NOT NULL,
    device_name character varying(100),
    device_type character varying(20) DEFAULT 'unknown'::character varying NOT NULL,
    platform character varying(30) DEFAULT 'web'::character varying NOT NULL,
    browser character varying(100),
    os character varying(100),
    app_version character varying(20),
    push_token text,
    push_provider character varying(20),
    is_trusted boolean DEFAULT false NOT NULL,
    trusted_at timestamp without time zone,
    last_ip character varying(45),
    last_active_at timestamp without time zone DEFAULT now(),
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


--
-- Name: TABLE user_devices; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.user_devices IS 'Persistent device registry for push notifications and trusted devices';


--
-- Name: COLUMN user_devices.device_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.user_devices.device_id IS 'Unique device identifier — fingerprint hash or client-generated UUID';


--
-- Name: COLUMN user_devices.push_token; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.user_devices.push_token IS 'FCM/APNs/WebPush token for sending push notifications';


--
-- Name: COLUMN user_devices.push_provider; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.user_devices.push_provider IS 'Push notification provider: fcm, apns, telegram, web_push';


--
-- Name: COLUMN user_devices.is_trusted; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.user_devices.is_trusted IS 'Trusted devices can skip 2FA verification';


--
-- Name: user_devices_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.user_devices_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_devices_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.user_devices_id_seq OWNED BY public.user_devices.id;


--
-- Name: user_login_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_login_history (
    id integer NOT NULL,
    user_id integer,
    email character varying(255) NOT NULL,
    ip_address character varying(45),
    user_agent text,
    device_type character varying(20),
    browser character varying(50),
    os character varying(50),
    country character varying(100),
    city character varying(100),
    login_method character varying(20) DEFAULT 'password'::character varying NOT NULL,
    status character varying(20) DEFAULT 'success'::character varying NOT NULL,
    failure_reason character varying(100),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    browser_version character varying(20),
    os_version character varying(30)
);


--
-- Name: TABLE user_login_history; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.user_login_history IS 'Tracks all login attempts for security auditing and fraud detection';


--
-- Name: COLUMN user_login_history.login_method; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.user_login_history.login_method IS 'password, google, facebook, api_token';


--
-- Name: COLUMN user_login_history.status; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.user_login_history.status IS 'success, failed, blocked, locked';


--
-- Name: user_login_history_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.user_login_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_login_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.user_login_history_id_seq OWNED BY public.user_login_history.id;


--
-- Name: user_mfa_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_mfa_settings (
    id integer NOT NULL,
    user_id integer NOT NULL,
    mfa_type character varying(20) NOT NULL,
    secret_key character varying(255),
    backup_codes text[],
    is_enabled boolean DEFAULT false,
    verified_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: user_mfa_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.user_mfa_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_mfa_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.user_mfa_settings_id_seq OWNED BY public.user_mfa_settings.id;


--
-- Name: user_notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_notifications (
    notification_id integer NOT NULL,
    user_id integer NOT NULL,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    type character varying(20) DEFAULT 'system'::character varying,
    is_read boolean DEFAULT false,
    link_url character varying(255),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT user_notifications_type_check CHECK (((type)::text = ANY (ARRAY[('cashback'::character varying)::text, ('withdrawal'::character varying)::text, ('system'::character varying)::text, ('promotion'::character varying)::text])))
);


--
-- Name: user_notifications_notification_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.user_notifications_notification_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_notifications_notification_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.user_notifications_notification_id_seq OWNED BY public.user_notifications.notification_id;


--
-- Name: user_ranks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_ranks (
    rank_id integer NOT NULL,
    rank_code character varying(20) NOT NULL,
    rank_name character varying(50) NOT NULL,
    rank_name_vi character varying(50) NOT NULL,
    min_orders integer DEFAULT 0 NOT NULL,
    cashback_min_percent numeric(5,2) NOT NULL,
    cashback_max_percent numeric(5,2) NOT NULL,
    cashback_weight_low numeric(5,2) NOT NULL,
    cashback_weight_high numeric(5,2) NOT NULL,
    weight_factor numeric(3,2) DEFAULT 0.70 NOT NULL,
    badge_color character varying(20) NOT NULL,
    badge_icon character varying(50),
    display_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: TABLE user_ranks; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.user_ranks IS 'User rank configuration with weighted cashback distribution';


--
-- Name: COLUMN user_ranks.cashback_weight_low; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.user_ranks.cashback_weight_low IS 'Lower bound of the preferred cashback range';


--
-- Name: COLUMN user_ranks.cashback_weight_high; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.user_ranks.cashback_weight_high IS 'Upper bound of the preferred cashback range';


--
-- Name: COLUMN user_ranks.weight_factor; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.user_ranks.weight_factor IS 'Probability (0-1) of using weighted range vs full range';


--
-- Name: user_ranks_rank_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.user_ranks_rank_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_ranks_rank_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.user_ranks_rank_id_seq OWNED BY public.user_ranks.rank_id;


--
-- Name: user_referral_tiers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_referral_tiers (
    id integer NOT NULL,
    user_id integer NOT NULL,
    tier_id integer NOT NULL,
    referral_count integer DEFAULT 0 NOT NULL,
    total_earnings numeric(12,2) DEFAULT 0 NOT NULL,
    achieved_at timestamp without time zone DEFAULT now() NOT NULL,
    expires_at timestamp without time zone,
    is_current boolean DEFAULT true NOT NULL
);


--
-- Name: TABLE user_referral_tiers; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.user_referral_tiers IS 'Tier hiện tại của user trong hệ thống giới thiệu';


--
-- Name: user_referral_tiers_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.user_referral_tiers_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_referral_tiers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.user_referral_tiers_id_seq OWNED BY public.user_referral_tiers.id;


--
-- Name: user_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_sessions (
    id integer NOT NULL,
    user_id integer NOT NULL,
    jti character varying(255) NOT NULL,
    device_type character varying(50),
    browser character varying(100),
    os character varying(100),
    ip_address character varying(45),
    login_method character varying(20) DEFAULT 'password'::character varying,
    last_active_at timestamp without time zone DEFAULT now(),
    created_at timestamp without time zone DEFAULT now(),
    expires_at timestamp without time zone NOT NULL,
    is_revoked boolean DEFAULT false,
    revoked_at timestamp without time zone
);


--
-- Name: TABLE user_sessions; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.user_sessions IS 'Active user sessions linked to refresh token JTIs';


--
-- Name: COLUMN user_sessions.jti; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.user_sessions.jti IS 'Current refresh token JTI (updated on rotation)';


--
-- Name: COLUMN user_sessions.is_revoked; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.user_sessions.is_revoked IS 'Session manually revoked (remote logout)';


--
-- Name: user_sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.user_sessions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_sessions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.user_sessions_id_seq OWNED BY public.user_sessions.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    user_id integer NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255),
    full_name character varying(100) NOT NULL,
    phone character varying(20),
    balance numeric(10,2) DEFAULT 0.00,
    is_verified boolean DEFAULT false,
    referral_code character varying(20),
    referred_by integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    role character varying(20) DEFAULT 'user'::character varying,
    bank_name character varying(100),
    bank_account_number character varying(50),
    bank_account_name character varying(100),
    google_id character varying(255),
    rank_code character varying(20) DEFAULT 'trainee'::character varying,
    total_orders integer DEFAULT 0,
    total_cashback_earned numeric(12,2) DEFAULT 0,
    rank_updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    facebook_id character varying(255),
    avatar_url character varying(500),
    avatar character varying(500),
    api_token character varying(64),
    coin_balance bigint DEFAULT 0,
    telegram_id character varying(50),
    failed_login_count integer DEFAULT 0,
    locked_until timestamp without time zone,
    account_status character varying(20) DEFAULT 'active'::character varying,
    password_changed_at timestamp without time zone,
    withdrawal_otp_enabled boolean DEFAULT false NOT NULL,
    deletion_requested_at timestamp without time zone,
    scheduled_deletion_at timestamp without time zone,
    CONSTRAINT chk_account_status CHECK (((account_status)::text = ANY ((ARRAY['active'::character varying, 'suspended'::character varying, 'blocked'::character varying, 'pending_verification'::character varying])::text[])))
);


--
-- Name: COLUMN users.role; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.users.role IS 'User role: user, admin, super_admin, cms_staff, social_staff';


--
-- Name: COLUMN users.google_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.users.google_id IS 'Google OAuth user ID for social login';


--
-- Name: COLUMN users.rank_code; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.users.rank_code IS 'Current user rank: trainee, expert, elite, champion, master';


--
-- Name: COLUMN users.total_orders; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.users.total_orders IS 'Total confirmed/approved/paid orders count';


--
-- Name: COLUMN users.facebook_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.users.facebook_id IS 'Facebook OAuth user ID for login';


--
-- Name: COLUMN users.api_token; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.users.api_token IS 'Personal API token for iPhone Shortcuts integration';


--
-- Name: COLUMN users.withdrawal_otp_enabled; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.users.withdrawal_otp_enabled IS 'Require OTP verification for withdrawal requests';


--
-- Name: users_user_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_user_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: users_user_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_user_id_seq OWNED BY public.users.user_id;


--
-- Name: v_recent_security_activity; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_recent_security_activity AS
 SELECT se.id,
    se.event_type,
    se.severity,
    se.ip_address,
    se.action_taken,
    se.created_at,
    u.email AS user_email,
    u.full_name AS user_name
   FROM (public.security_events se
     LEFT JOIN public.users u ON ((se.user_id = u.user_id)))
  ORDER BY se.created_at DESC
 LIMIT 100;


--
-- Name: v_security_metrics; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_security_metrics AS
 SELECT ( SELECT count(*) AS count
           FROM public.security_events
          WHERE (security_events.created_at >= CURRENT_DATE)) AS today_events,
    ( SELECT count(*) AS count
           FROM public.security_events
          WHERE (((security_events.severity)::text = 'critical'::text) AND (security_events.resolved = false))) AS active_critical,
    ( SELECT count(*) AS count
           FROM public.ip_blacklist
          WHERE (ip_blacklist.is_active = true)) AS blocked_ips,
    ( SELECT count(*) AS count
           FROM public.ip_whitelist
          WHERE (ip_whitelist.is_active = true)) AS whitelisted_ips,
    ( SELECT count(*) AS count
           FROM public.approval_workflows
          WHERE ((approval_workflows.status)::text = 'pending'::text)) AS pending_approvals,
    ( SELECT count(*) AS count
           FROM public.security_alerts
          WHERE (security_alerts.is_read = false)) AS unread_alerts,
    ( SELECT count(*) AS count
           FROM public.security_events
          WHERE (((security_events.event_type)::text = 'admin_brute_force'::text) AND (security_events.created_at >= (CURRENT_TIMESTAMP - '24:00:00'::interval)))) AS brute_force_24h,
    ( SELECT count(*) AS count
           FROM public.user_mfa_settings
          WHERE (user_mfa_settings.is_enabled = true)) AS mfa_enabled_users;


--
-- Name: v_share_deal_click_order_match; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_share_deal_click_order_match AS
 SELECT sd.id AS share_deal_id,
    sd.share_code,
    sd.sharer_user_id,
    sd.short_url_id,
    sd.item_id AS share_deal_item_id,
    sd.shop_id AS share_deal_shop_id,
    ucl.log_id AS click_log_id,
    ucl.clicker_user_id AS click_user_id,
    ucl.ip_address AS click_ip,
    ucl.device_fingerprint AS click_fingerprint,
    ucl.clicked_at AS click_time,
    u.referral_code AS clicker_ref_code,
    u.email AS clicker_email
   FROM ((public.share_deals sd
     LEFT JOIN public.url_click_logs ucl ON ((ucl.url_id = sd.short_url_id)))
     LEFT JOIN public.users u ON ((u.user_id = ucl.clicker_user_id)))
  WHERE (((sd.status)::text = 'active'::text) AND (ucl.clicked_at > (now() - '30 days'::interval)))
  ORDER BY ucl.clicked_at DESC;


--
-- Name: VIEW v_share_deal_click_order_match; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON VIEW public.v_share_deal_click_order_match IS 'View to match Share Deal clicks with potential orders. 
 clicker_user_id = the actual BUYER (not the sharer).
 Use click_time and clicker_user_id to match with Shopee orders.';


--
-- Name: v_suspicious_fingerprints; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_suspicious_fingerprints AS
 SELECT fingerprint_logs.fingerprint,
    count(DISTINCT fingerprint_logs.user_id) AS user_count,
    count(DISTINCT fingerprint_logs.ip_address) AS ip_count,
    count(*) AS total_logs,
    min(fingerprint_logs.created_at) AS first_seen,
    max(fingerprint_logs.created_at) AS last_seen,
    array_agg(DISTINCT fingerprint_logs.context_type) AS contexts
   FROM public.fingerprint_logs
  WHERE (fingerprint_logs.fingerprint IS NOT NULL)
  GROUP BY fingerprint_logs.fingerprint
 HAVING (count(DISTINCT fingerprint_logs.user_id) > 1)
  ORDER BY (count(DISTINCT fingerprint_logs.user_id)) DESC;


--
-- Name: VIEW v_suspicious_fingerprints; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON VIEW public.v_suspicious_fingerprints IS 'Fingerprints used by multiple users - potential fraud indicator';


--
-- Name: withdrawal_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.withdrawal_requests (
    withdrawal_id integer NOT NULL,
    user_id integer NOT NULL,
    amount numeric(10,2) NOT NULL,
    method character varying(50) NOT NULL,
    account_details jsonb NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying,
    requested_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    processed_at timestamp without time zone,
    completed_at timestamp without time zone,
    admin_note text,
    CONSTRAINT withdrawal_requests_method_check CHECK (((method)::text = ANY (ARRAY[('bank_transfer'::character varying)::text, ('paypal'::character varying)::text, ('ewallet'::character varying)::text, ('voucher'::character varying)::text]))),
    CONSTRAINT withdrawal_requests_status_check CHECK (((status)::text = ANY (ARRAY[('pending'::character varying)::text, ('processing'::character varying)::text, ('completed'::character varying)::text, ('rejected'::character varying)::text])))
);


--
-- Name: withdrawal_requests_withdrawal_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.withdrawal_requests_withdrawal_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: withdrawal_requests_withdrawal_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.withdrawal_requests_withdrawal_id_seq OWNED BY public.withdrawal_requests.withdrawal_id;


--
-- Name: accesstrade_campaign_links id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accesstrade_campaign_links ALTER COLUMN id SET DEFAULT nextval('public.accesstrade_campaign_links_id_seq'::regclass);


--
-- Name: accesstrade_configs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accesstrade_configs ALTER COLUMN id SET DEFAULT nextval('public.accesstrade_configs_id_seq'::regclass);


--
-- Name: accesstrade_conversions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accesstrade_conversions ALTER COLUMN id SET DEFAULT nextval('public.accesstrade_conversions_id_seq'::regclass);


--
-- Name: addon_messages id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.addon_messages ALTER COLUMN id SET DEFAULT nextval('public.addon_messages_id_seq'::regclass);


--
-- Name: admin_audit_logs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_audit_logs ALTER COLUMN id SET DEFAULT nextval('public.admin_audit_logs_id_seq'::regclass);


--
-- Name: admins admin_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admins ALTER COLUMN admin_id SET DEFAULT nextval('public.admins_admin_id_seq'::regclass);


--
-- Name: announcement_comments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.announcement_comments ALTER COLUMN id SET DEFAULT nextval('public.announcement_comments_id_seq'::regclass);


--
-- Name: announcement_likes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.announcement_likes ALTER COLUMN id SET DEFAULT nextval('public.announcement_likes_id_seq'::regclass);


--
-- Name: announcements id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.announcements ALTER COLUMN id SET DEFAULT nextval('public.announcements_id_seq'::regclass);


--
-- Name: approval_workflows id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_workflows ALTER COLUMN id SET DEFAULT nextval('public.approval_workflows_id_seq'::regclass);


--
-- Name: bank_accounts bank_account_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_accounts ALTER COLUMN bank_account_id SET DEFAULT nextval('public.bank_accounts_bank_account_id_seq'::regclass);


--
-- Name: banners banner_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.banners ALTER COLUMN banner_id SET DEFAULT nextval('public.banners_banner_id_seq'::regclass);


--
-- Name: cashback_offers offer_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cashback_offers ALTER COLUMN offer_id SET DEFAULT nextval('public.cashback_offers_offer_id_seq'::regclass);


--
-- Name: cashback_transactions transaction_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cashback_transactions ALTER COLUMN transaction_id SET DEFAULT nextval('public.cashback_transactions_transaction_id_seq'::regclass);


--
-- Name: categories category_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories ALTER COLUMN category_id SET DEFAULT nextval('public.categories_category_id_seq'::regclass);


--
-- Name: chat_messages id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_messages ALTER COLUMN id SET DEFAULT nextval('public.chat_messages_id_seq'::regclass);


--
-- Name: chat_rooms id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_rooms ALTER COLUMN id SET DEFAULT nextval('public.chat_rooms_id_seq'::regclass);


--
-- Name: chatbot_sessions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chatbot_sessions ALTER COLUMN id SET DEFAULT nextval('public.chatbot_sessions_id_seq'::regclass);


--
-- Name: click_tracking click_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.click_tracking ALTER COLUMN click_id SET DEFAULT nextval('public.click_tracking_click_id_seq'::regclass);


--
-- Name: cms_careers career_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_careers ALTER COLUMN career_id SET DEFAULT nextval('public.cms_careers_career_id_seq'::regclass);


--
-- Name: cms_categories category_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_categories ALTER COLUMN category_id SET DEFAULT nextval('public.cms_categories_category_id_seq'::regclass);


--
-- Name: cms_contacts contact_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_contacts ALTER COLUMN contact_id SET DEFAULT nextval('public.cms_contacts_contact_id_seq'::regclass);


--
-- Name: cms_faqs faq_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_faqs ALTER COLUMN faq_id SET DEFAULT nextval('public.cms_faqs_faq_id_seq'::regclass);


--
-- Name: cms_partnerships partnership_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_partnerships ALTER COLUMN partnership_id SET DEFAULT nextval('public.cms_partnerships_partnership_id_seq'::regclass);


--
-- Name: cms_posts post_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_posts ALTER COLUMN post_id SET DEFAULT nextval('public.cms_posts_post_id_seq'::regclass);


--
-- Name: cms_settings setting_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_settings ALTER COLUMN setting_id SET DEFAULT nextval('public.cms_settings_setting_id_seq'::regclass);


--
-- Name: coin_config id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coin_config ALTER COLUMN id SET DEFAULT nextval('public.coin_config_id_seq'::regclass);


--
-- Name: coin_transactions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coin_transactions ALTER COLUMN id SET DEFAULT nextval('public.coin_transactions_id_seq'::regclass);


--
-- Name: collection_items id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.collection_items ALTER COLUMN id SET DEFAULT nextval('public.collection_items_id_seq'::regclass);


--
-- Name: collections id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.collections ALTER COLUMN id SET DEFAULT nextval('public.collections_id_seq'::regclass);


--
-- Name: coupon_claims id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coupon_claims ALTER COLUMN id SET DEFAULT nextval('public.coupon_claims_id_seq'::regclass);


--
-- Name: coupons id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coupons ALTER COLUMN id SET DEFAULT nextval('public.coupons_id_seq'::regclass);


--
-- Name: daily_checkin_clicks id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_checkin_clicks ALTER COLUMN id SET DEFAULT nextval('public.daily_checkin_clicks_id_seq'::regclass);


--
-- Name: daily_checkins id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_checkins ALTER COLUMN id SET DEFAULT nextval('public.daily_checkins_id_seq'::regclass);


--
-- Name: event_prizes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_prizes ALTER COLUMN id SET DEFAULT nextval('public.event_prizes_id_seq'::regclass);


--
-- Name: events id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events ALTER COLUMN id SET DEFAULT nextval('public.events_id_seq'::regclass);


--
-- Name: facebook_auth id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.facebook_auth ALTER COLUMN id SET DEFAULT nextval('public.facebook_auth_id_seq'::regclass);


--
-- Name: fingerprint_logs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fingerprint_logs ALTER COLUMN id SET DEFAULT nextval('public.fingerprint_logs_id_seq'::regclass);


--
-- Name: game_plays id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.game_plays ALTER COLUMN id SET DEFAULT nextval('public.game_plays_id_seq'::regclass);


--
-- Name: ip_blacklist id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ip_blacklist ALTER COLUMN id SET DEFAULT nextval('public.ip_blacklist_id_seq'::regclass);


--
-- Name: ip_whitelist id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ip_whitelist ALTER COLUMN id SET DEFAULT nextval('public.ip_whitelist_id_seq'::regclass);


--
-- Name: lazada_configs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lazada_configs ALTER COLUMN id SET DEFAULT nextval('public.lazada_configs_id_seq'::regclass);


--
-- Name: lazada_products id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lazada_products ALTER COLUMN id SET DEFAULT nextval('public.lazada_products_id_seq'::regclass);


--
-- Name: managed_flash_deals id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.managed_flash_deals ALTER COLUMN id SET DEFAULT nextval('public.managed_flash_deals_id_seq'::regclass);


--
-- Name: media media_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media ALTER COLUMN media_id SET DEFAULT nextval('public.media_media_id_seq'::regclass);


--
-- Name: merchants merchant_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.merchants ALTER COLUMN merchant_id SET DEFAULT nextval('public.merchants_merchant_id_seq'::regclass);


--
-- Name: messenger_link_tokens id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messenger_link_tokens ALTER COLUMN id SET DEFAULT nextval('public.messenger_link_tokens_id_seq'::regclass);


--
-- Name: minigames id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.minigames ALTER COLUMN id SET DEFAULT nextval('public.minigames_id_seq'::regclass);


--
-- Name: mission_banned_users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mission_banned_users ALTER COLUMN id SET DEFAULT nextval('public.mission_banned_users_id_seq'::regclass);


--
-- Name: mission_submissions submission_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mission_submissions ALTER COLUMN submission_id SET DEFAULT nextval('public.mission_submissions_submission_id_seq'::regclass);


--
-- Name: missions mission_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.missions ALTER COLUMN mission_id SET DEFAULT nextval('public.missions_mission_id_seq'::regclass);


--
-- Name: mobile_extensions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mobile_extensions ALTER COLUMN id SET DEFAULT nextval('public.mobile_extensions_id_seq'::regclass);


--
-- Name: moderation_reports report_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.moderation_reports ALTER COLUMN report_id SET DEFAULT nextval('public.moderation_reports_report_id_seq'::regclass);


--
-- Name: notification_preferences id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences ALTER COLUMN id SET DEFAULT nextval('public.notification_preferences_id_seq'::regclass);


--
-- Name: order_claims id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_claims ALTER COLUMN id SET DEFAULT nextval('public.order_claims_id_seq'::regclass);


--
-- Name: partner_api_usage usage_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_api_usage ALTER COLUMN usage_id SET DEFAULT nextval('public.partner_api_usage_usage_id_seq'::regclass);


--
-- Name: partner_creatives creative_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_creatives ALTER COLUMN creative_id SET DEFAULT nextval('public.partner_creatives_creative_id_seq'::regclass);


--
-- Name: partner_extension_logs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_extension_logs ALTER COLUMN id SET DEFAULT nextval('public.partner_extension_logs_id_seq'::regclass);


--
-- Name: partner_extension_plans id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_extension_plans ALTER COLUMN id SET DEFAULT nextval('public.partner_extension_plans_id_seq'::regclass);


--
-- Name: partner_landing_pages page_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_landing_pages ALTER COLUMN page_id SET DEFAULT nextval('public.partner_landing_pages_page_id_seq'::regclass);


--
-- Name: partner_license_keys id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_license_keys ALTER COLUMN id SET DEFAULT nextval('public.partner_license_keys_id_seq'::regclass);


--
-- Name: partner_profiles partner_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_profiles ALTER COLUMN partner_id SET DEFAULT nextval('public.partner_profiles_partner_id_seq'::regclass);


--
-- Name: partner_subscriptions subscription_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_subscriptions ALTER COLUMN subscription_id SET DEFAULT nextval('public.partner_subscriptions_subscription_id_seq'::regclass);


--
-- Name: partner_voucher_usage id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_voucher_usage ALTER COLUMN id SET DEFAULT nextval('public.partner_voucher_usage_id_seq'::regclass);


--
-- Name: partner_vouchers id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_vouchers ALTER COLUMN id SET DEFAULT nextval('public.partner_vouchers_id_seq'::regclass);


--
-- Name: payment_records id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_records ALTER COLUMN id SET DEFAULT nextval('public.payment_records_id_seq'::regclass);


--
-- Name: platform_configs config_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.platform_configs ALTER COLUMN config_id SET DEFAULT nextval('public.platform_configs_config_id_seq'::regclass);


--
-- Name: poll_options id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.poll_options ALTER COLUMN id SET DEFAULT nextval('public.poll_options_id_seq'::regclass);


--
-- Name: poll_votes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.poll_votes ALTER COLUMN id SET DEFAULT nextval('public.poll_votes_id_seq'::regclass);


--
-- Name: polls id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls ALTER COLUMN id SET DEFAULT nextval('public.polls_id_seq'::regclass);


--
-- Name: post_comments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_comments ALTER COLUMN id SET DEFAULT nextval('public.post_comments_id_seq'::regclass);


--
-- Name: post_likes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_likes ALTER COLUMN id SET DEFAULT nextval('public.post_likes_id_seq'::regclass);


--
-- Name: post_media id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_media ALTER COLUMN id SET DEFAULT nextval('public.post_media_id_seq'::regclass);


--
-- Name: posts id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.posts ALTER COLUMN id SET DEFAULT nextval('public.posts_id_seq'::regclass);


--
-- Name: price_alerts id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.price_alerts ALTER COLUMN id SET DEFAULT nextval('public.price_alerts_id_seq'::regclass);


--
-- Name: product_price_history id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_price_history ALTER COLUMN id SET DEFAULT nextval('public.product_price_history_id_seq'::regclass);


--
-- Name: rank_configs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rank_configs ALTER COLUMN id SET DEFAULT nextval('public.rank_configs_id_seq'::regclass);


--
-- Name: referral_earnings referral_earning_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referral_earnings ALTER COLUMN referral_earning_id SET DEFAULT nextval('public.referral_earnings_referral_earning_id_seq'::regclass);


--
-- Name: referral_tiers id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referral_tiers ALTER COLUMN id SET DEFAULT nextval('public.referral_tiers_id_seq'::regclass);


--
-- Name: reward_redemptions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reward_redemptions ALTER COLUMN id SET DEFAULT nextval('public.reward_redemptions_id_seq'::regclass);


--
-- Name: rewards id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rewards ALTER COLUMN id SET DEFAULT nextval('public.rewards_id_seq'::regclass);


--
-- Name: saved_products id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_products ALTER COLUMN id SET DEFAULT nextval('public.saved_products_id_seq'::regclass);


--
-- Name: security_alerts id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.security_alerts ALTER COLUMN id SET DEFAULT nextval('public.security_alerts_id_seq'::regclass);


--
-- Name: security_events id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.security_events ALTER COLUMN id SET DEFAULT nextval('public.security_events_id_seq'::regclass);


--
-- Name: share_deal_conversions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.share_deal_conversions ALTER COLUMN id SET DEFAULT nextval('public.share_deal_conversions_id_seq'::regclass);


--
-- Name: share_deal_leaderboard id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.share_deal_leaderboard ALTER COLUMN id SET DEFAULT nextval('public.share_deal_leaderboard_id_seq'::regclass);


--
-- Name: share_deals id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.share_deals ALTER COLUMN id SET DEFAULT nextval('public.share_deals_id_seq'::regclass);


--
-- Name: shopee_configs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_configs ALTER COLUMN id SET DEFAULT nextval('public.shopee_configs_id_seq'::regclass);


--
-- Name: shopee_lb_daily_summary id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_lb_daily_summary ALTER COLUMN id SET DEFAULT nextval('public.shopee_lb_daily_summary_id_seq'::regclass);


--
-- Name: shopee_lb_product_tracking id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_lb_product_tracking ALTER COLUMN id SET DEFAULT nextval('public.shopee_lb_product_tracking_id_seq'::regclass);


--
-- Name: shopee_lb_products id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_lb_products ALTER COLUMN id SET DEFAULT nextval('public.shopee_lb_products_id_seq'::regclass);


--
-- Name: shopee_lb_shops id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_lb_shops ALTER COLUMN id SET DEFAULT nextval('public.shopee_lb_shops_id_seq'::regclass);


--
-- Name: shopee_orders id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_orders ALTER COLUMN id SET DEFAULT nextval('public.shopee_orders_id_seq'::regclass);


--
-- Name: shortened_urls url_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shortened_urls ALTER COLUMN url_id SET DEFAULT nextval('public.shortened_urls_url_id_seq'::regclass);


--
-- Name: social_channels id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_channels ALTER COLUMN id SET DEFAULT nextval('public.social_channels_id_seq'::regclass);


--
-- Name: staff_permissions permission_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_permissions ALTER COLUMN permission_id SET DEFAULT nextval('public.staff_permissions_permission_id_seq'::regclass);


--
-- Name: support_ticket_replies id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_ticket_replies ALTER COLUMN id SET DEFAULT nextval('public.support_ticket_replies_id_seq'::regclass);


--
-- Name: support_tickets id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_tickets ALTER COLUMN id SET DEFAULT nextval('public.support_tickets_id_seq'::regclass);


--
-- Name: telegram_link_codes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_link_codes ALTER COLUMN id SET DEFAULT nextval('public.telegram_link_codes_id_seq'::regclass);


--
-- Name: telegram_ops_draft_media id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_ops_draft_media ALTER COLUMN id SET DEFAULT nextval('public.telegram_ops_draft_media_id_seq'::regclass);


--
-- Name: telegram_ops_drafts id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_ops_drafts ALTER COLUMN id SET DEFAULT nextval('public.telegram_ops_drafts_id_seq'::regclass);


--
-- Name: telegram_ops_staff_links id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_ops_staff_links ALTER COLUMN id SET DEFAULT nextval('public.telegram_ops_staff_links_id_seq'::regclass);


--
-- Name: url_click_logs log_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.url_click_logs ALTER COLUMN log_id SET DEFAULT nextval('public.url_click_logs_log_id_seq'::regclass);


--
-- Name: user_blocks block_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_blocks ALTER COLUMN block_id SET DEFAULT nextval('public.user_blocks_block_id_seq'::regclass);


--
-- Name: user_devices id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_devices ALTER COLUMN id SET DEFAULT nextval('public.user_devices_id_seq'::regclass);


--
-- Name: user_login_history id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_login_history ALTER COLUMN id SET DEFAULT nextval('public.user_login_history_id_seq'::regclass);


--
-- Name: user_mfa_settings id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_mfa_settings ALTER COLUMN id SET DEFAULT nextval('public.user_mfa_settings_id_seq'::regclass);


--
-- Name: user_notifications notification_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_notifications ALTER COLUMN notification_id SET DEFAULT nextval('public.user_notifications_notification_id_seq'::regclass);


--
-- Name: user_ranks rank_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_ranks ALTER COLUMN rank_id SET DEFAULT nextval('public.user_ranks_rank_id_seq'::regclass);


--
-- Name: user_referral_tiers id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_referral_tiers ALTER COLUMN id SET DEFAULT nextval('public.user_referral_tiers_id_seq'::regclass);


--
-- Name: user_sessions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions ALTER COLUMN id SET DEFAULT nextval('public.user_sessions_id_seq'::regclass);


--
-- Name: users user_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN user_id SET DEFAULT nextval('public.users_user_id_seq'::regclass);


--
-- Name: withdrawal_requests withdrawal_id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.withdrawal_requests ALTER COLUMN withdrawal_id SET DEFAULT nextval('public.withdrawal_requests_withdrawal_id_seq'::regclass);


--
-- Name: accesstrade_campaign_links accesstrade_campaign_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accesstrade_campaign_links
    ADD CONSTRAINT accesstrade_campaign_links_pkey PRIMARY KEY (id);


--
-- Name: accesstrade_campaign_links accesstrade_campaign_links_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accesstrade_campaign_links
    ADD CONSTRAINT accesstrade_campaign_links_slug_key UNIQUE (slug);


--
-- Name: accesstrade_configs accesstrade_configs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accesstrade_configs
    ADD CONSTRAINT accesstrade_configs_pkey PRIMARY KEY (id);


--
-- Name: accesstrade_configs accesstrade_configs_region_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accesstrade_configs
    ADD CONSTRAINT accesstrade_configs_region_key UNIQUE (region);


--
-- Name: accesstrade_conversions accesstrade_conversions_conversion_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accesstrade_conversions
    ADD CONSTRAINT accesstrade_conversions_conversion_id_key UNIQUE (conversion_id);


--
-- Name: accesstrade_conversions accesstrade_conversions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accesstrade_conversions
    ADD CONSTRAINT accesstrade_conversions_pkey PRIMARY KEY (id);


--
-- Name: addon_messages addon_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.addon_messages
    ADD CONSTRAINT addon_messages_pkey PRIMARY KEY (id);


--
-- Name: admin_audit_logs admin_audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_audit_logs
    ADD CONSTRAINT admin_audit_logs_pkey PRIMARY KEY (id);


--
-- Name: admins admins_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admins
    ADD CONSTRAINT admins_pkey PRIMARY KEY (admin_id);


--
-- Name: admins admins_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admins
    ADD CONSTRAINT admins_username_key UNIQUE (username);


--
-- Name: announcement_comments announcement_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.announcement_comments
    ADD CONSTRAINT announcement_comments_pkey PRIMARY KEY (id);


--
-- Name: announcement_likes announcement_likes_announcement_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.announcement_likes
    ADD CONSTRAINT announcement_likes_announcement_id_user_id_key UNIQUE (announcement_id, user_id);


--
-- Name: announcement_likes announcement_likes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.announcement_likes
    ADD CONSTRAINT announcement_likes_pkey PRIMARY KEY (id);


--
-- Name: announcements announcements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.announcements
    ADD CONSTRAINT announcements_pkey PRIMARY KEY (id);


--
-- Name: approval_workflows approval_workflows_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_workflows
    ADD CONSTRAINT approval_workflows_pkey PRIMARY KEY (id);


--
-- Name: bank_accounts bank_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_accounts
    ADD CONSTRAINT bank_accounts_pkey PRIMARY KEY (bank_account_id);


--
-- Name: banners banners_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.banners
    ADD CONSTRAINT banners_pkey PRIMARY KEY (banner_id);


--
-- Name: cashback_offers cashback_offers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cashback_offers
    ADD CONSTRAINT cashback_offers_pkey PRIMARY KEY (offer_id);


--
-- Name: cashback_transactions cashback_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cashback_transactions
    ADD CONSTRAINT cashback_transactions_pkey PRIMARY KEY (transaction_id);


--
-- Name: categories categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_pkey PRIMARY KEY (category_id);


--
-- Name: categories categories_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.categories
    ADD CONSTRAINT categories_slug_key UNIQUE (slug);


--
-- Name: chat_messages chat_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_messages
    ADD CONSTRAINT chat_messages_pkey PRIMARY KEY (id);


--
-- Name: chat_rooms chat_rooms_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_rooms
    ADD CONSTRAINT chat_rooms_name_key UNIQUE (name);


--
-- Name: chat_rooms chat_rooms_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_rooms
    ADD CONSTRAINT chat_rooms_pkey PRIMARY KEY (id);


--
-- Name: chatbot_sessions chatbot_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chatbot_sessions
    ADD CONSTRAINT chatbot_sessions_pkey PRIMARY KEY (id);


--
-- Name: chatbot_sessions chatbot_sessions_platform_platform_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chatbot_sessions
    ADD CONSTRAINT chatbot_sessions_platform_platform_user_id_key UNIQUE (platform, platform_user_id);


--
-- Name: click_tracking click_tracking_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.click_tracking
    ADD CONSTRAINT click_tracking_pkey PRIMARY KEY (click_id);


--
-- Name: click_tracking click_tracking_tracking_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.click_tracking
    ADD CONSTRAINT click_tracking_tracking_token_key UNIQUE (tracking_token);


--
-- Name: cms_careers cms_careers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_careers
    ADD CONSTRAINT cms_careers_pkey PRIMARY KEY (career_id);


--
-- Name: cms_careers cms_careers_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_careers
    ADD CONSTRAINT cms_careers_slug_key UNIQUE (slug);


--
-- Name: cms_categories cms_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_categories
    ADD CONSTRAINT cms_categories_pkey PRIMARY KEY (category_id);


--
-- Name: cms_categories cms_categories_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_categories
    ADD CONSTRAINT cms_categories_slug_key UNIQUE (slug);


--
-- Name: cms_contacts cms_contacts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_contacts
    ADD CONSTRAINT cms_contacts_pkey PRIMARY KEY (contact_id);


--
-- Name: cms_faqs cms_faqs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_faqs
    ADD CONSTRAINT cms_faqs_pkey PRIMARY KEY (faq_id);


--
-- Name: cms_partnerships cms_partnerships_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_partnerships
    ADD CONSTRAINT cms_partnerships_pkey PRIMARY KEY (partnership_id);


--
-- Name: cms_posts cms_posts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_posts
    ADD CONSTRAINT cms_posts_pkey PRIMARY KEY (post_id);


--
-- Name: cms_posts cms_posts_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_posts
    ADD CONSTRAINT cms_posts_slug_key UNIQUE (slug);


--
-- Name: cms_settings cms_settings_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_settings
    ADD CONSTRAINT cms_settings_key_key UNIQUE (key);


--
-- Name: cms_settings cms_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_settings
    ADD CONSTRAINT cms_settings_pkey PRIMARY KEY (setting_id);


--
-- Name: coin_config coin_config_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coin_config
    ADD CONSTRAINT coin_config_pkey PRIMARY KEY (id);


--
-- Name: coin_transactions coin_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coin_transactions
    ADD CONSTRAINT coin_transactions_pkey PRIMARY KEY (id);


--
-- Name: collection_items collection_items_collection_id_saved_product_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.collection_items
    ADD CONSTRAINT collection_items_collection_id_saved_product_id_key UNIQUE (collection_id, saved_product_id);


--
-- Name: collection_items collection_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.collection_items
    ADD CONSTRAINT collection_items_pkey PRIMARY KEY (id);


--
-- Name: collections collections_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.collections
    ADD CONSTRAINT collections_pkey PRIMARY KEY (id);


--
-- Name: collections collections_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.collections
    ADD CONSTRAINT collections_slug_key UNIQUE (slug);


--
-- Name: coupon_claims coupon_claims_coupon_id_user_id_claimed_at_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coupon_claims
    ADD CONSTRAINT coupon_claims_coupon_id_user_id_claimed_at_key UNIQUE (coupon_id, user_id, claimed_at);


--
-- Name: coupon_claims coupon_claims_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coupon_claims
    ADD CONSTRAINT coupon_claims_pkey PRIMARY KEY (id);


--
-- Name: coupons coupons_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coupons
    ADD CONSTRAINT coupons_code_key UNIQUE (code);


--
-- Name: coupons coupons_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coupons
    ADD CONSTRAINT coupons_pkey PRIMARY KEY (id);


--
-- Name: daily_checkin_clicks daily_checkin_clicks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_checkin_clicks
    ADD CONSTRAINT daily_checkin_clicks_pkey PRIMARY KEY (id);


--
-- Name: daily_checkin_clicks daily_checkin_clicks_user_date_mission_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_checkin_clicks
    ADD CONSTRAINT daily_checkin_clicks_user_date_mission_unique UNIQUE (user_id, checkin_date, mission_number);


--
-- Name: daily_checkins daily_checkins_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_checkins
    ADD CONSTRAINT daily_checkins_pkey PRIMARY KEY (id);


--
-- Name: daily_checkins daily_checkins_user_id_checkin_date_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_checkins
    ADD CONSTRAINT daily_checkins_user_id_checkin_date_key UNIQUE (user_id, checkin_date);


--
-- Name: event_prizes event_prizes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_prizes
    ADD CONSTRAINT event_prizes_pkey PRIMARY KEY (id);


--
-- Name: events events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_pkey PRIMARY KEY (id);


--
-- Name: events events_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_slug_key UNIQUE (slug);


--
-- Name: facebook_auth facebook_auth_facebook_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.facebook_auth
    ADD CONSTRAINT facebook_auth_facebook_id_key UNIQUE (facebook_id);


--
-- Name: facebook_auth facebook_auth_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.facebook_auth
    ADD CONSTRAINT facebook_auth_pkey PRIMARY KEY (id);


--
-- Name: facebook_auth facebook_auth_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.facebook_auth
    ADD CONSTRAINT facebook_auth_user_id_key UNIQUE (user_id);


--
-- Name: fingerprint_logs fingerprint_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fingerprint_logs
    ADD CONSTRAINT fingerprint_logs_pkey PRIMARY KEY (id);


--
-- Name: game_plays game_plays_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.game_plays
    ADD CONSTRAINT game_plays_pkey PRIMARY KEY (id);


--
-- Name: ip_blacklist ip_blacklist_ip_address_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ip_blacklist
    ADD CONSTRAINT ip_blacklist_ip_address_key UNIQUE (ip_address);


--
-- Name: ip_blacklist ip_blacklist_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ip_blacklist
    ADD CONSTRAINT ip_blacklist_pkey PRIMARY KEY (id);


--
-- Name: ip_whitelist ip_whitelist_ip_address_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ip_whitelist
    ADD CONSTRAINT ip_whitelist_ip_address_key UNIQUE (ip_address);


--
-- Name: ip_whitelist ip_whitelist_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ip_whitelist
    ADD CONSTRAINT ip_whitelist_pkey PRIMARY KEY (id);


--
-- Name: lazada_configs lazada_configs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lazada_configs
    ADD CONSTRAINT lazada_configs_pkey PRIMARY KEY (id);


--
-- Name: lazada_products lazada_products_item_campaign_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lazada_products
    ADD CONSTRAINT lazada_products_item_campaign_unique UNIQUE (item_id, campaign_id);


--
-- Name: lazada_products lazada_products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lazada_products
    ADD CONSTRAINT lazada_products_pkey PRIMARY KEY (id);


--
-- Name: managed_flash_deals managed_flash_deals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.managed_flash_deals
    ADD CONSTRAINT managed_flash_deals_pkey PRIMARY KEY (id);


--
-- Name: media media_file_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media
    ADD CONSTRAINT media_file_name_key UNIQUE (file_name);


--
-- Name: media media_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media
    ADD CONSTRAINT media_pkey PRIMARY KEY (media_id);


--
-- Name: merchants merchants_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.merchants
    ADD CONSTRAINT merchants_pkey PRIMARY KEY (merchant_id);


--
-- Name: messenger_link_tokens messenger_link_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messenger_link_tokens
    ADD CONSTRAINT messenger_link_tokens_pkey PRIMARY KEY (id);


--
-- Name: messenger_link_tokens messenger_link_tokens_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messenger_link_tokens
    ADD CONSTRAINT messenger_link_tokens_token_key UNIQUE (token);


--
-- Name: minigames minigames_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.minigames
    ADD CONSTRAINT minigames_pkey PRIMARY KEY (id);


--
-- Name: mission_banned_users mission_banned_users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mission_banned_users
    ADD CONSTRAINT mission_banned_users_pkey PRIMARY KEY (id);


--
-- Name: mission_banned_users mission_banned_users_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mission_banned_users
    ADD CONSTRAINT mission_banned_users_user_id_key UNIQUE (user_id);


--
-- Name: mission_submissions mission_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mission_submissions
    ADD CONSTRAINT mission_submissions_pkey PRIMARY KEY (submission_id);


--
-- Name: missions missions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.missions
    ADD CONSTRAINT missions_pkey PRIMARY KEY (mission_id);


--
-- Name: mobile_extensions mobile_extensions_module_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mobile_extensions
    ADD CONSTRAINT mobile_extensions_module_key_key UNIQUE (module_key);


--
-- Name: mobile_extensions mobile_extensions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mobile_extensions
    ADD CONSTRAINT mobile_extensions_pkey PRIMARY KEY (id);


--
-- Name: moderation_reports moderation_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.moderation_reports
    ADD CONSTRAINT moderation_reports_pkey PRIMARY KEY (report_id);


--
-- Name: notification_preferences notification_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_pkey PRIMARY KEY (id);


--
-- Name: notification_preferences notification_preferences_user_id_notification_type_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_user_id_notification_type_key UNIQUE (user_id, notification_type);


--
-- Name: order_claims order_claims_order_sn_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_claims
    ADD CONSTRAINT order_claims_order_sn_key UNIQUE (order_sn);


--
-- Name: order_claims order_claims_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_claims
    ADD CONSTRAINT order_claims_pkey PRIMARY KEY (id);


--
-- Name: partner_api_usage partner_api_usage_partner_id_period_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_api_usage
    ADD CONSTRAINT partner_api_usage_partner_id_period_key UNIQUE (partner_id, period);


--
-- Name: partner_api_usage partner_api_usage_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_api_usage
    ADD CONSTRAINT partner_api_usage_pkey PRIMARY KEY (usage_id);


--
-- Name: partner_creatives partner_creatives_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_creatives
    ADD CONSTRAINT partner_creatives_pkey PRIMARY KEY (creative_id);


--
-- Name: partner_extension_logs partner_extension_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_extension_logs
    ADD CONSTRAINT partner_extension_logs_pkey PRIMARY KEY (id);


--
-- Name: partner_extension_plans partner_extension_plans_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_extension_plans
    ADD CONSTRAINT partner_extension_plans_code_key UNIQUE (code);


--
-- Name: partner_extension_plans partner_extension_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_extension_plans
    ADD CONSTRAINT partner_extension_plans_pkey PRIMARY KEY (id);


--
-- Name: partner_landing_pages partner_landing_pages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_landing_pages
    ADD CONSTRAINT partner_landing_pages_pkey PRIMARY KEY (page_id);


--
-- Name: partner_landing_pages partner_landing_pages_slug_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_landing_pages
    ADD CONSTRAINT partner_landing_pages_slug_unique UNIQUE (slug);


--
-- Name: partner_license_keys partner_license_keys_license_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_license_keys
    ADD CONSTRAINT partner_license_keys_license_key_key UNIQUE (license_key);


--
-- Name: partner_license_keys partner_license_keys_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_license_keys
    ADD CONSTRAINT partner_license_keys_pkey PRIMARY KEY (id);


--
-- Name: partner_profiles partner_profiles_nickname_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_profiles
    ADD CONSTRAINT partner_profiles_nickname_key UNIQUE (nickname);


--
-- Name: partner_profiles partner_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_profiles
    ADD CONSTRAINT partner_profiles_pkey PRIMARY KEY (partner_id);


--
-- Name: partner_profiles partner_profiles_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_profiles
    ADD CONSTRAINT partner_profiles_user_id_key UNIQUE (user_id);


--
-- Name: partner_subscriptions partner_subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_subscriptions
    ADD CONSTRAINT partner_subscriptions_pkey PRIMARY KEY (subscription_id);


--
-- Name: partner_voucher_usage partner_voucher_usage_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_voucher_usage
    ADD CONSTRAINT partner_voucher_usage_pkey PRIMARY KEY (id);


--
-- Name: partner_vouchers partner_vouchers_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_vouchers
    ADD CONSTRAINT partner_vouchers_code_key UNIQUE (code);


--
-- Name: partner_vouchers partner_vouchers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_vouchers
    ADD CONSTRAINT partner_vouchers_pkey PRIMARY KEY (id);


--
-- Name: payment_records payment_records_order_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_records
    ADD CONSTRAINT payment_records_order_code_key UNIQUE (order_code);


--
-- Name: payment_records payment_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_records
    ADD CONSTRAINT payment_records_pkey PRIMARY KEY (id);


--
-- Name: platform_configs platform_configs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.platform_configs
    ADD CONSTRAINT platform_configs_pkey PRIMARY KEY (config_id);


--
-- Name: platform_configs platform_configs_platform_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.platform_configs
    ADD CONSTRAINT platform_configs_platform_key UNIQUE (platform);


--
-- Name: poll_options poll_options_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.poll_options
    ADD CONSTRAINT poll_options_pkey PRIMARY KEY (id);


--
-- Name: poll_votes poll_votes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.poll_votes
    ADD CONSTRAINT poll_votes_pkey PRIMARY KEY (id);


--
-- Name: poll_votes poll_votes_poll_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.poll_votes
    ADD CONSTRAINT poll_votes_poll_id_user_id_key UNIQUE (poll_id, user_id);


--
-- Name: polls polls_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls
    ADD CONSTRAINT polls_pkey PRIMARY KEY (id);


--
-- Name: polls polls_post_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls
    ADD CONSTRAINT polls_post_id_key UNIQUE (post_id);


--
-- Name: post_comments post_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_comments
    ADD CONSTRAINT post_comments_pkey PRIMARY KEY (id);


--
-- Name: post_likes post_likes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_likes
    ADD CONSTRAINT post_likes_pkey PRIMARY KEY (id);


--
-- Name: post_likes post_likes_post_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_likes
    ADD CONSTRAINT post_likes_post_id_user_id_key UNIQUE (post_id, user_id);


--
-- Name: post_media post_media_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_media
    ADD CONSTRAINT post_media_pkey PRIMARY KEY (id);


--
-- Name: posts posts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.posts
    ADD CONSTRAINT posts_pkey PRIMARY KEY (id);


--
-- Name: price_alerts price_alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.price_alerts
    ADD CONSTRAINT price_alerts_pkey PRIMARY KEY (id);


--
-- Name: product_price_history product_price_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_price_history
    ADD CONSTRAINT product_price_history_pkey PRIMARY KEY (id);


--
-- Name: product_price_history product_price_history_platform_shop_id_item_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_price_history
    ADD CONSTRAINT product_price_history_platform_shop_id_item_id_key UNIQUE (platform, shop_id, item_id);


--
-- Name: rank_configs rank_configs_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rank_configs
    ADD CONSTRAINT rank_configs_code_key UNIQUE (code);


--
-- Name: rank_configs rank_configs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rank_configs
    ADD CONSTRAINT rank_configs_pkey PRIMARY KEY (id);


--
-- Name: referral_earnings referral_earnings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referral_earnings
    ADD CONSTRAINT referral_earnings_pkey PRIMARY KEY (referral_earning_id);


--
-- Name: referral_tiers referral_tiers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referral_tiers
    ADD CONSTRAINT referral_tiers_pkey PRIMARY KEY (id);


--
-- Name: reward_redemptions reward_redemptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reward_redemptions
    ADD CONSTRAINT reward_redemptions_pkey PRIMARY KEY (id);


--
-- Name: rewards rewards_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rewards
    ADD CONSTRAINT rewards_pkey PRIMARY KEY (id);


--
-- Name: saved_products saved_products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_products
    ADD CONSTRAINT saved_products_pkey PRIMARY KEY (id);


--
-- Name: security_alerts security_alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.security_alerts
    ADD CONSTRAINT security_alerts_pkey PRIMARY KEY (id);


--
-- Name: security_events security_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.security_events
    ADD CONSTRAINT security_events_pkey PRIMARY KEY (id);


--
-- Name: share_deal_conversions share_deal_conversions_order_id_order_platform_order_item_i_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.share_deal_conversions
    ADD CONSTRAINT share_deal_conversions_order_id_order_platform_order_item_i_key UNIQUE (order_id, order_platform, order_item_id);


--
-- Name: share_deal_conversions share_deal_conversions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.share_deal_conversions
    ADD CONSTRAINT share_deal_conversions_pkey PRIMARY KEY (id);


--
-- Name: share_deal_leaderboard share_deal_leaderboard_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.share_deal_leaderboard
    ADD CONSTRAINT share_deal_leaderboard_pkey PRIMARY KEY (id);


--
-- Name: share_deal_leaderboard share_deal_leaderboard_user_id_period_month_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.share_deal_leaderboard
    ADD CONSTRAINT share_deal_leaderboard_user_id_period_month_key UNIQUE (user_id, period_month);


--
-- Name: share_deals share_deals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.share_deals
    ADD CONSTRAINT share_deals_pkey PRIMARY KEY (id);


--
-- Name: share_deals share_deals_share_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.share_deals
    ADD CONSTRAINT share_deals_share_code_key UNIQUE (share_code);


--
-- Name: shopee_configs shopee_configs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_configs
    ADD CONSTRAINT shopee_configs_pkey PRIMARY KEY (id);


--
-- Name: shopee_configs shopee_configs_region_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_configs
    ADD CONSTRAINT shopee_configs_region_key UNIQUE (region);


--
-- Name: shopee_lb_daily_summary shopee_lb_daily_summary_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_lb_daily_summary
    ADD CONSTRAINT shopee_lb_daily_summary_pkey PRIMARY KEY (id);


--
-- Name: shopee_lb_daily_summary shopee_lb_daily_summary_summary_date_leaderboard_type_time__key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_lb_daily_summary
    ADD CONSTRAINT shopee_lb_daily_summary_summary_date_leaderboard_type_time__key UNIQUE (summary_date, leaderboard_type, time_window, channel, category_id);


--
-- Name: shopee_lb_product_tracking shopee_lb_product_tracking_item_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_lb_product_tracking
    ADD CONSTRAINT shopee_lb_product_tracking_item_id_key UNIQUE (item_id);


--
-- Name: shopee_lb_product_tracking shopee_lb_product_tracking_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_lb_product_tracking
    ADD CONSTRAINT shopee_lb_product_tracking_pkey PRIMARY KEY (id);


--
-- Name: shopee_lb_products shopee_lb_products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_lb_products
    ADD CONSTRAINT shopee_lb_products_pkey PRIMARY KEY (id);


--
-- Name: shopee_lb_shops shopee_lb_shops_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_lb_shops
    ADD CONSTRAINT shopee_lb_shops_pkey PRIMARY KEY (id);


--
-- Name: shopee_lb_shops shopee_lb_shops_shop_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_lb_shops
    ADD CONSTRAINT shopee_lb_shops_shop_id_key UNIQUE (shop_id);


--
-- Name: shopee_lb_snapshots shopee_lb_snapshots_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_lb_snapshots
    ADD CONSTRAINT shopee_lb_snapshots_pkey PRIMARY KEY (id);


--
-- Name: shopee_orders shopee_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_orders
    ADD CONSTRAINT shopee_orders_pkey PRIMARY KEY (id);


--
-- Name: shortened_urls shortened_urls_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shortened_urls
    ADD CONSTRAINT shortened_urls_pkey PRIMARY KEY (url_id);


--
-- Name: shortened_urls shortened_urls_short_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shortened_urls
    ADD CONSTRAINT shortened_urls_short_code_key UNIQUE (short_code);


--
-- Name: social_channels social_channels_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_channels
    ADD CONSTRAINT social_channels_pkey PRIMARY KEY (id);


--
-- Name: staff_permissions staff_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_permissions
    ADD CONSTRAINT staff_permissions_pkey PRIMARY KEY (permission_id);


--
-- Name: staff_permissions staff_permissions_user_id_module_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_permissions
    ADD CONSTRAINT staff_permissions_user_id_module_key UNIQUE (user_id, module);


--
-- Name: support_ticket_replies support_ticket_replies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_ticket_replies
    ADD CONSTRAINT support_ticket_replies_pkey PRIMARY KEY (id);


--
-- Name: support_tickets support_tickets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT support_tickets_pkey PRIMARY KEY (id);


--
-- Name: support_tickets support_tickets_ticket_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT support_tickets_ticket_number_key UNIQUE (ticket_number);


--
-- Name: telegram_link_codes telegram_link_codes_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_link_codes
    ADD CONSTRAINT telegram_link_codes_code_key UNIQUE (code);


--
-- Name: telegram_link_codes telegram_link_codes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_link_codes
    ADD CONSTRAINT telegram_link_codes_pkey PRIMARY KEY (id);


--
-- Name: telegram_ops_draft_media telegram_ops_draft_media_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_ops_draft_media
    ADD CONSTRAINT telegram_ops_draft_media_pkey PRIMARY KEY (id);


--
-- Name: telegram_ops_drafts telegram_ops_drafts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_ops_drafts
    ADD CONSTRAINT telegram_ops_drafts_pkey PRIMARY KEY (id);


--
-- Name: telegram_ops_staff_links telegram_ops_staff_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_ops_staff_links
    ADD CONSTRAINT telegram_ops_staff_links_pkey PRIMARY KEY (id);


--
-- Name: telegram_ops_staff_links telegram_ops_staff_links_telegram_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_ops_staff_links
    ADD CONSTRAINT telegram_ops_staff_links_telegram_user_id_key UNIQUE (telegram_user_id);


--
-- Name: bank_accounts unique_user_bank_account; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_accounts
    ADD CONSTRAINT unique_user_bank_account UNIQUE (user_id, bank_code, account_number);


--
-- Name: user_blocks uq_user_blocks_blocker_blocked; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_blocks
    ADD CONSTRAINT uq_user_blocks_blocker_blocked UNIQUE (blocker_user_id, blocked_user_id);


--
-- Name: user_devices uq_user_devices_user_device; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_devices
    ADD CONSTRAINT uq_user_devices_user_device UNIQUE (user_id, device_id);


--
-- Name: url_click_logs url_click_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.url_click_logs
    ADD CONSTRAINT url_click_logs_pkey PRIMARY KEY (log_id);


--
-- Name: user_blocks user_blocks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_blocks
    ADD CONSTRAINT user_blocks_pkey PRIMARY KEY (block_id);


--
-- Name: user_devices user_devices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_devices
    ADD CONSTRAINT user_devices_pkey PRIMARY KEY (id);


--
-- Name: user_login_history user_login_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_login_history
    ADD CONSTRAINT user_login_history_pkey PRIMARY KEY (id);


--
-- Name: user_mfa_settings user_mfa_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_mfa_settings
    ADD CONSTRAINT user_mfa_settings_pkey PRIMARY KEY (id);


--
-- Name: user_notifications user_notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_notifications
    ADD CONSTRAINT user_notifications_pkey PRIMARY KEY (notification_id);


--
-- Name: user_ranks user_ranks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_ranks
    ADD CONSTRAINT user_ranks_pkey PRIMARY KEY (rank_id);


--
-- Name: user_ranks user_ranks_rank_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_ranks
    ADD CONSTRAINT user_ranks_rank_code_key UNIQUE (rank_code);


--
-- Name: user_referral_tiers user_referral_tiers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_referral_tiers
    ADD CONSTRAINT user_referral_tiers_pkey PRIMARY KEY (id);


--
-- Name: user_referral_tiers user_referral_tiers_user_id_tier_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_referral_tiers
    ADD CONSTRAINT user_referral_tiers_user_id_tier_id_key UNIQUE (user_id, tier_id);


--
-- Name: user_sessions user_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_pkey PRIMARY KEY (id);


--
-- Name: users users_api_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_api_token_key UNIQUE (api_token);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_facebook_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_facebook_id_key UNIQUE (facebook_id);


--
-- Name: users users_google_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_google_id_key UNIQUE (google_id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (user_id);


--
-- Name: users users_referral_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_referral_code_key UNIQUE (referral_code);


--
-- Name: users users_telegram_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_telegram_id_key UNIQUE (telegram_id);


--
-- Name: withdrawal_requests withdrawal_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.withdrawal_requests
    ADD CONSTRAINT withdrawal_requests_pkey PRIMARY KEY (withdrawal_id);


--
-- Name: idx_accesstrade_campaign_links_active_sort; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_accesstrade_campaign_links_active_sort ON public.accesstrade_campaign_links USING btree (is_active, sort_order, id);


--
-- Name: idx_accesstrade_campaign_links_category_sort; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_accesstrade_campaign_links_category_sort ON public.accesstrade_campaign_links USING btree (category_sort_order, sort_order, id);


--
-- Name: idx_accesstrade_campaign_links_ios_dashboard; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_accesstrade_campaign_links_ios_dashboard ON public.accesstrade_campaign_links USING btree (show_on_ios_dashboard, is_active, sort_order, id);


--
-- Name: idx_accesstrade_campaign_links_ios_dashboard_category_sort; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_accesstrade_campaign_links_ios_dashboard_category_sort ON public.accesstrade_campaign_links USING btree (show_on_ios_dashboard, is_active, category_sort_order, sort_order, id);


--
-- Name: idx_accesstrade_campaign_links_ios_page; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_accesstrade_campaign_links_ios_page ON public.accesstrade_campaign_links USING btree (show_on_ios_page, is_active, sort_order, id);


--
-- Name: idx_accesstrade_campaign_links_ios_page_category_sort; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_accesstrade_campaign_links_ios_page_category_sort ON public.accesstrade_campaign_links USING btree (show_on_ios_page, is_active, category_sort_order, sort_order, id);


--
-- Name: idx_accesstrade_campaign_links_web_homepage; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_accesstrade_campaign_links_web_homepage ON public.accesstrade_campaign_links USING btree (show_on_web_homepage, is_active, sort_order, id);


--
-- Name: idx_accesstrade_configs_region; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_accesstrade_configs_region ON public.accesstrade_configs USING btree (region);


--
-- Name: idx_accesstrade_conversions_region; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_accesstrade_conversions_region ON public.accesstrade_conversions USING btree (region);


--
-- Name: idx_accesstrade_conversions_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_accesstrade_conversions_status ON public.accesstrade_conversions USING btree (accesstrade_status);


--
-- Name: idx_accesstrade_conversions_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_accesstrade_conversions_user_id ON public.accesstrade_conversions USING btree (user_id);


--
-- Name: idx_accesstrade_pending_coin_credit; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_accesstrade_pending_coin_credit ON public.accesstrade_conversions USING btree (status, coins_credited) WHERE (((status)::text = 'approved'::text) AND (coins_credited = false));


--
-- Name: idx_addon_messages_affiliate; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_addon_messages_affiliate ON public.addon_messages USING btree (has_affiliate_link, created_at DESC);


--
-- Name: idx_addon_messages_channel; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_addon_messages_channel ON public.addon_messages USING btree (channel_username);


--
-- Name: idx_addon_messages_channel_msg; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_addon_messages_channel_msg ON public.addon_messages USING btree (channel_username, message_id);


--
-- Name: idx_announcement_comments_announcement; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_announcement_comments_announcement ON public.announcement_comments USING btree (announcement_id);


--
-- Name: idx_announcement_comments_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_announcement_comments_created ON public.announcement_comments USING btree (created_at);


--
-- Name: idx_announcement_comments_parent; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_announcement_comments_parent ON public.announcement_comments USING btree (parent_id);


--
-- Name: idx_announcement_comments_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_announcement_comments_user ON public.announcement_comments USING btree (user_id);


--
-- Name: idx_announcement_likes_announcement; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_announcement_likes_announcement ON public.announcement_likes USING btree (announcement_id);


--
-- Name: idx_announcement_likes_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_announcement_likes_user ON public.announcement_likes USING btree (user_id);


--
-- Name: idx_announcements_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_announcements_active ON public.announcements USING btree (is_active, published_at DESC);


--
-- Name: idx_announcements_pinned; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_announcements_pinned ON public.announcements USING btree (is_pinned, published_at DESC);


--
-- Name: idx_approval_workflows_requester; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_approval_workflows_requester ON public.approval_workflows USING btree (requester_id, created_at DESC);


--
-- Name: idx_approval_workflows_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_approval_workflows_status ON public.approval_workflows USING btree (status, created_at DESC);


--
-- Name: idx_approval_workflows_target; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_approval_workflows_target ON public.approval_workflows USING btree (target_type, target_id);


--
-- Name: idx_audit_logs_action; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_action ON public.admin_audit_logs USING btree (action);


--
-- Name: idx_audit_logs_admin_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_admin_user_id ON public.admin_audit_logs USING btree (admin_user_id);


--
-- Name: idx_audit_logs_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_created_at ON public.admin_audit_logs USING btree (created_at);


--
-- Name: idx_audit_logs_target; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_logs_target ON public.admin_audit_logs USING btree (target_type, target_id);


--
-- Name: idx_bank_accounts_is_default; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bank_accounts_is_default ON public.bank_accounts USING btree (user_id, is_default) WHERE (is_default = true);


--
-- Name: idx_bank_accounts_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bank_accounts_user_id ON public.bank_accounts USING btree (user_id);


--
-- Name: idx_banners_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_banners_active ON public.banners USING btree (is_active, sort_order) WHERE (is_active = true);


--
-- Name: idx_banners_platform; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_banners_platform ON public.banners USING btree (platform) WHERE (is_active = true);


--
-- Name: idx_chat_messages_room_id_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chat_messages_room_id_created_at ON public.chat_messages USING btree (room_id, created_at DESC);


--
-- Name: idx_chat_messages_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chat_messages_user_id ON public.chat_messages USING btree (user_id);


--
-- Name: idx_chat_rooms_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chat_rooms_slug ON public.chat_rooms USING btree (slug);


--
-- Name: idx_chatbot_sessions_platform; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chatbot_sessions_platform ON public.chatbot_sessions USING btree (platform);


--
-- Name: idx_chatbot_sessions_platform_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chatbot_sessions_platform_user_id ON public.chatbot_sessions USING btree (platform_user_id);


--
-- Name: idx_chatbot_sessions_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chatbot_sessions_user_id ON public.chatbot_sessions USING btree (user_id);


--
-- Name: idx_checkin_clicks_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_checkin_clicks_date ON public.daily_checkin_clicks USING btree (checkin_date);


--
-- Name: idx_checkin_clicks_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_checkin_clicks_status ON public.daily_checkin_clicks USING btree (status);


--
-- Name: idx_checkin_clicks_subid3; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_checkin_clicks_subid3 ON public.daily_checkin_clicks USING btree (sub_id3);


--
-- Name: idx_checkin_clicks_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_checkin_clicks_user ON public.daily_checkin_clicks USING btree (user_id);


--
-- Name: idx_checkin_clicks_user_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_checkin_clicks_user_date ON public.daily_checkin_clicks USING btree (user_id, checkin_date);


--
-- Name: idx_click_tracking_fingerprint; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_click_tracking_fingerprint ON public.click_tracking USING btree (device_fingerprint) WHERE (device_fingerprint IS NOT NULL);


--
-- Name: idx_cms_careers_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cms_careers_status ON public.cms_careers USING btree (status);


--
-- Name: idx_cms_categories_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cms_categories_type ON public.cms_categories USING btree (type);


--
-- Name: idx_cms_contacts_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cms_contacts_status ON public.cms_contacts USING btree (status);


--
-- Name: idx_cms_faqs_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cms_faqs_category ON public.cms_faqs USING btree (category_id);


--
-- Name: idx_cms_posts_published; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cms_posts_published ON public.cms_posts USING btree (published_at) WHERE ((status)::text = 'published'::text);


--
-- Name: idx_cms_posts_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cms_posts_slug ON public.cms_posts USING btree (slug);


--
-- Name: idx_cms_posts_source_url; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_cms_posts_source_url ON public.cms_posts USING btree (source_url) WHERE (source_url IS NOT NULL);


--
-- Name: idx_cms_posts_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cms_posts_status ON public.cms_posts USING btree (status);


--
-- Name: idx_cms_posts_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cms_posts_type ON public.cms_posts USING btree (type);


--
-- Name: idx_coin_transactions_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_coin_transactions_created_at ON public.coin_transactions USING btree (created_at DESC);


--
-- Name: idx_coin_transactions_reference; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_coin_transactions_reference ON public.coin_transactions USING btree (reference_type, reference_id);


--
-- Name: idx_coin_transactions_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_coin_transactions_type ON public.coin_transactions USING btree (type);


--
-- Name: idx_coin_transactions_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_coin_transactions_user_id ON public.coin_transactions USING btree (user_id);


--
-- Name: idx_collection_items_collection; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_collection_items_collection ON public.collection_items USING btree (collection_id);


--
-- Name: idx_collections_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_collections_slug ON public.collections USING btree (slug);


--
-- Name: idx_collections_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_collections_user_id ON public.collections USING btree (user_id);


--
-- Name: idx_conversions_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_conversions_created ON public.share_deal_conversions USING btree (created_at);


--
-- Name: idx_conversions_fraud; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_conversions_fraud ON public.share_deal_conversions USING btree (fraud_score);


--
-- Name: idx_conversions_order; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_conversions_order ON public.share_deal_conversions USING btree (order_id, order_platform);


--
-- Name: idx_conversions_share_deal; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_conversions_share_deal ON public.share_deal_conversions USING btree (share_deal_id);


--
-- Name: idx_conversions_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_conversions_status ON public.share_deal_conversions USING btree (status);


--
-- Name: idx_coupon_claims_coupon; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_coupon_claims_coupon ON public.coupon_claims USING btree (coupon_id);


--
-- Name: idx_coupon_claims_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_coupon_claims_status ON public.coupon_claims USING btree (user_id, status);


--
-- Name: idx_coupon_claims_used; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_coupon_claims_used ON public.coupon_claims USING btree (coupon_id, user_id) WHERE ((status)::text = 'used'::text);


--
-- Name: idx_coupon_claims_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_coupon_claims_user ON public.coupon_claims USING btree (user_id);


--
-- Name: idx_coupons_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_coupons_active ON public.coupons USING btree (is_active, is_public) WHERE (is_active = true);


--
-- Name: idx_coupons_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_coupons_category ON public.coupons USING btree (category_id) WHERE (category_id IS NOT NULL);


--
-- Name: idx_coupons_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_coupons_code ON public.coupons USING btree (code);


--
-- Name: idx_coupons_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_coupons_expires ON public.coupons USING btree (expires_at) WHERE (expires_at IS NOT NULL);


--
-- Name: idx_coupons_featured; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_coupons_featured ON public.coupons USING btree (is_featured, sort_order) WHERE ((is_featured = true) AND (is_active = true));


--
-- Name: idx_coupons_merchant; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_coupons_merchant ON public.coupons USING btree (merchant_id) WHERE (merchant_id IS NOT NULL);


--
-- Name: idx_coupons_platform; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_coupons_platform ON public.coupons USING btree (platform) WHERE (platform IS NOT NULL);


--
-- Name: idx_creatives_partner; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_creatives_partner ON public.partner_creatives USING btree (partner_id);


--
-- Name: idx_daily_checkins_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_daily_checkins_date ON public.daily_checkins USING btree (checkin_date);


--
-- Name: idx_daily_checkins_user_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_daily_checkins_user_date ON public.daily_checkins USING btree (user_id, checkin_date DESC);


--
-- Name: idx_daily_checkins_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_daily_checkins_user_id ON public.daily_checkins USING btree (user_id);


--
-- Name: idx_event_prizes_event; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_event_prizes_event ON public.event_prizes USING btree (event_id);


--
-- Name: idx_events_dates; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_events_dates ON public.events USING btree (start_date, end_date);


--
-- Name: idx_events_featured; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_events_featured ON public.events USING btree (is_featured) WHERE (is_featured = true);


--
-- Name: idx_events_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_events_slug ON public.events USING btree (slug);


--
-- Name: idx_events_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_events_status ON public.events USING btree (status);


--
-- Name: idx_events_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_events_type ON public.events USING btree (type);


--
-- Name: idx_facebook_auth_facebook_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_facebook_auth_facebook_id ON public.facebook_auth USING btree (facebook_id);


--
-- Name: idx_facebook_auth_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_facebook_auth_user_id ON public.facebook_auth USING btree (user_id);


--
-- Name: idx_fingerprint_logs_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_fingerprint_logs_created_at ON public.fingerprint_logs USING btree (created_at);


--
-- Name: idx_fingerprint_logs_fingerprint; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_fingerprint_logs_fingerprint ON public.fingerprint_logs USING btree (fingerprint);


--
-- Name: idx_fingerprint_logs_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_fingerprint_logs_user_id ON public.fingerprint_logs USING btree (user_id);


--
-- Name: idx_game_plays_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_game_plays_created ON public.game_plays USING btree (created_at);


--
-- Name: idx_game_plays_event; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_game_plays_event ON public.game_plays USING btree (event_id);


--
-- Name: idx_game_plays_leaderboard; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_game_plays_leaderboard ON public.game_plays USING btree (xu_reward, user_id) WHERE ((status)::text = 'completed'::text);


--
-- Name: idx_game_plays_minigame; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_game_plays_minigame ON public.game_plays USING btree (minigame_id);


--
-- Name: idx_game_plays_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_game_plays_user ON public.game_plays USING btree (user_id);


--
-- Name: idx_game_plays_user_event_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_game_plays_user_event_date ON public.game_plays USING btree (user_id, event_id, created_at);


--
-- Name: idx_ip_blacklist_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ip_blacklist_active ON public.ip_blacklist USING btree (is_active);


--
-- Name: idx_ip_blacklist_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ip_blacklist_expires ON public.ip_blacklist USING btree (expires_at);


--
-- Name: idx_ip_whitelist_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ip_whitelist_active ON public.ip_whitelist USING btree (is_active);


--
-- Name: idx_lazada_products_campaign; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lazada_products_campaign ON public.lazada_products USING btree (campaign_id);


--
-- Name: idx_lazada_products_commission; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lazada_products_commission ON public.lazada_products USING btree (commission);


--
-- Name: idx_lazada_products_synced; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lazada_products_synced ON public.lazada_products USING btree (synced_at);


--
-- Name: idx_lb_daily_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_daily_date ON public.shopee_lb_daily_summary USING btree (summary_date DESC);


--
-- Name: idx_lb_daily_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_daily_type ON public.shopee_lb_daily_summary USING btree (leaderboard_type, time_window, summary_date DESC);


--
-- Name: idx_lb_prod_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_prod_category ON public.shopee_lb_products USING btree (category_id, created_at DESC);


--
-- Name: idx_lb_prod_commission; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_prod_commission ON public.shopee_lb_products USING btree (commission_seller_pct DESC);


--
-- Name: idx_lb_prod_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_prod_date ON public.shopee_lb_products USING btree (created_at DESC);


--
-- Name: idx_lb_prod_item; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_prod_item ON public.shopee_lb_products USING btree (item_id, created_at DESC);


--
-- Name: idx_lb_prod_location; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_prod_location ON public.shopee_lb_products USING btree (shop_location);


--
-- Name: idx_lb_prod_rank; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_prod_rank ON public.shopee_lb_products USING btree (snapshot_id, rank_position);


--
-- Name: idx_lb_prod_revenue; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_prod_revenue ON public.shopee_lb_products USING btree (est_revenue DESC);


--
-- Name: idx_lb_prod_shop; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_prod_shop ON public.shopee_lb_products USING btree (shop_id, created_at DESC);


--
-- Name: idx_lb_prod_snapshot; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_prod_snapshot ON public.shopee_lb_products USING btree (snapshot_id);


--
-- Name: idx_lb_prod_sold; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_prod_sold ON public.shopee_lb_products USING btree (sold_period DESC);


--
-- Name: idx_lb_shop_appearances; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_shop_appearances ON public.shopee_lb_shops USING btree (total_appearances DESC);


--
-- Name: idx_lb_shop_location; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_shop_location ON public.shopee_lb_shops USING btree (shop_location);


--
-- Name: idx_lb_snap_cat; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_snap_cat ON public.shopee_lb_snapshots USING btree (category_id, crawled_at DESC);


--
-- Name: idx_lb_snap_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_snap_date ON public.shopee_lb_snapshots USING btree (crawled_at DESC);


--
-- Name: idx_lb_snap_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_snap_type ON public.shopee_lb_snapshots USING btree (leaderboard_type, time_window, crawled_at DESC);


--
-- Name: idx_lb_track_appearances; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_track_appearances ON public.shopee_lb_product_tracking USING btree (total_appearances DESC);


--
-- Name: idx_lb_track_last_seen; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_track_last_seen ON public.shopee_lb_product_tracking USING btree (last_seen_at DESC);


--
-- Name: idx_lb_track_shop; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_track_shop ON public.shopee_lb_product_tracking USING btree (shop_id);


--
-- Name: idx_lb_track_streak; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lb_track_streak ON public.shopee_lb_product_tracking USING btree (streak_days DESC);


--
-- Name: idx_leaderboard_period; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_leaderboard_period ON public.share_deal_leaderboard USING btree (period_month);


--
-- Name: idx_leaderboard_rank; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_leaderboard_rank ON public.share_deal_leaderboard USING btree (period_month, rank_position);


--
-- Name: idx_leaderboard_reward_distributed; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_leaderboard_reward_distributed ON public.share_deal_leaderboard USING btree (reward_xu) WHERE (reward_xu > 0);


--
-- Name: idx_login_history_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_login_history_email ON public.user_login_history USING btree (email, created_at DESC);


--
-- Name: idx_login_history_ip; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_login_history_ip ON public.user_login_history USING btree (ip_address, created_at DESC);


--
-- Name: idx_login_history_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_login_history_status ON public.user_login_history USING btree (status, created_at DESC);


--
-- Name: idx_login_history_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_login_history_user_id ON public.user_login_history USING btree (user_id, created_at DESC);


--
-- Name: idx_managed_flash_deals_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_managed_flash_deals_active ON public.managed_flash_deals USING btree (is_active, start_time, end_time);


--
-- Name: idx_managed_flash_deals_featured; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_managed_flash_deals_featured ON public.managed_flash_deals USING btree (is_featured) WHERE (is_featured = true);


--
-- Name: idx_managed_flash_deals_merchant; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_managed_flash_deals_merchant ON public.managed_flash_deals USING btree (merchant_id);


--
-- Name: idx_managed_flash_deals_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_managed_flash_deals_time ON public.managed_flash_deals USING btree (start_time, end_time);


--
-- Name: idx_media_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_media_created_at ON public.media USING btree (created_at DESC);


--
-- Name: idx_media_entity; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_media_entity ON public.media USING btree (entity_type, entity_id);


--
-- Name: idx_media_file_name; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_media_file_name ON public.media USING btree (file_name);


--
-- Name: idx_media_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_media_type ON public.media USING btree (type);


--
-- Name: idx_media_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_media_user_id ON public.media USING btree (user_id);


--
-- Name: idx_merchants_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_merchants_category ON public.merchants USING btree (category_id, is_active);


--
-- Name: idx_merchants_name; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_merchants_name ON public.merchants USING btree (merchant_name);


--
-- Name: idx_messenger_link_tokens_psid; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_messenger_link_tokens_psid ON public.messenger_link_tokens USING btree (psid);


--
-- Name: idx_messenger_link_tokens_token; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_messenger_link_tokens_token ON public.messenger_link_tokens USING btree (token);


--
-- Name: idx_mfa_enabled; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mfa_enabled ON public.user_mfa_settings USING btree (is_enabled);


--
-- Name: idx_mfa_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mfa_user ON public.user_mfa_settings USING btree (user_id);


--
-- Name: idx_minigames_event; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_minigames_event ON public.minigames USING btree (event_id);


--
-- Name: idx_minigames_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_minigames_type ON public.minigames USING btree (game_type);


--
-- Name: idx_mission_banned_users; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mission_banned_users ON public.mission_banned_users USING btree (user_id);


--
-- Name: idx_mission_submissions_mission; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mission_submissions_mission ON public.mission_submissions USING btree (mission_id);


--
-- Name: idx_mission_submissions_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mission_submissions_status ON public.mission_submissions USING btree (status);


--
-- Name: idx_mission_submissions_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mission_submissions_user ON public.mission_submissions USING btree (user_id);


--
-- Name: idx_missions_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_missions_active ON public.missions USING btree (is_active, starts_at, expires_at);


--
-- Name: idx_mobile_extensions_is_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mobile_extensions_is_active ON public.mobile_extensions USING btree (is_active);


--
-- Name: idx_mobile_extensions_module_key; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mobile_extensions_module_key ON public.mobile_extensions USING btree (module_key);


--
-- Name: idx_mobile_extensions_placement; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mobile_extensions_placement ON public.mobile_extensions USING btree (placement);


--
-- Name: idx_moderation_reports_reporter_target; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_moderation_reports_reporter_target ON public.moderation_reports USING btree (reporter_user_id, target_type, target_id);


--
-- Name: idx_moderation_reports_reviewed_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_moderation_reports_reviewed_by ON public.moderation_reports USING btree (reviewed_by);


--
-- Name: idx_moderation_reports_target; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_moderation_reports_target ON public.moderation_reports USING btree (target_type, target_id);


--
-- Name: idx_notification_preferences_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_preferences_user_id ON public.notification_preferences USING btree (user_id);


--
-- Name: idx_notifications_user_read; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_user_read ON public.user_notifications USING btree (user_id, is_read);


--
-- Name: idx_offers_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_offers_active ON public.cashback_offers USING btree (is_active, start_date, end_date);


--
-- Name: idx_offers_merchant; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_offers_merchant ON public.cashback_offers USING btree (merchant_id);


--
-- Name: idx_order_claims_order_sn_platform; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_order_claims_order_sn_platform ON public.order_claims USING btree (order_sn, platform);


--
-- Name: idx_order_claims_platform; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_order_claims_platform ON public.order_claims USING btree (platform);


--
-- Name: idx_order_claims_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_order_claims_status ON public.order_claims USING btree (status);


--
-- Name: idx_order_claims_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_order_claims_user ON public.order_claims USING btree (user_id);


--
-- Name: idx_pages_partner; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pages_partner ON public.partner_landing_pages USING btree (partner_id);


--
-- Name: idx_pages_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pages_slug ON public.partner_landing_pages USING btree (slug) WHERE (is_published = true);


--
-- Name: idx_partner_api_key; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_partner_api_key ON public.partner_profiles USING btree (api_key_hash) WHERE (api_key_hash IS NOT NULL);


--
-- Name: idx_partner_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_partner_expires ON public.partner_profiles USING btree (subscription_expires_at) WHERE (((tier)::text <> 'free'::text) AND ((status)::text = 'active'::text));


--
-- Name: idx_partner_nickname; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_partner_nickname ON public.partner_profiles USING btree (nickname);


--
-- Name: idx_partner_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_partner_status ON public.partner_profiles USING btree (status);


--
-- Name: idx_partner_voucher_usage_partner; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_partner_voucher_usage_partner ON public.partner_voucher_usage USING btree (partner_id);


--
-- Name: idx_partner_voucher_usage_voucher; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_partner_voucher_usage_voucher ON public.partner_voucher_usage USING btree (voucher_id);


--
-- Name: idx_partner_vouchers_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_partner_vouchers_code ON public.partner_vouchers USING btree (code);


--
-- Name: idx_payment_records_order_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payment_records_order_code ON public.payment_records USING btree (order_code);


--
-- Name: idx_payment_records_payment_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payment_records_payment_type ON public.payment_records USING btree (payment_type);


--
-- Name: idx_payment_records_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payment_records_status ON public.payment_records USING btree (payment_status, created_at DESC);


--
-- Name: idx_payment_records_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_payment_records_user_id ON public.payment_records USING btree (user_id, created_at DESC);


--
-- Name: idx_pel_action; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pel_action ON public.partner_extension_logs USING btree (action);


--
-- Name: idx_pel_user_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pel_user_date ON public.partner_extension_logs USING btree (user_id, created_at);


--
-- Name: idx_platform_configs_is_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_platform_configs_is_active ON public.platform_configs USING btree (is_active);


--
-- Name: idx_platform_configs_platform; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_platform_configs_platform ON public.platform_configs USING btree (platform);


--
-- Name: idx_platform_configs_verification_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_platform_configs_verification_status ON public.platform_configs USING btree (verification_status);


--
-- Name: idx_plk_batch; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_plk_batch ON public.partner_license_keys USING btree (batch_id);


--
-- Name: idx_plk_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_plk_expires ON public.partner_license_keys USING btree (expires_at);


--
-- Name: idx_plk_key; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_plk_key ON public.partner_license_keys USING btree (license_key);


--
-- Name: idx_plk_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_plk_status ON public.partner_license_keys USING btree (status);


--
-- Name: idx_plk_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_plk_user ON public.partner_license_keys USING btree (user_id);


--
-- Name: idx_poll_options_poll_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_poll_options_poll_id ON public.poll_options USING btree (poll_id);


--
-- Name: idx_poll_votes_option_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_poll_votes_option_id ON public.poll_votes USING btree (option_id);


--
-- Name: idx_poll_votes_poll_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_poll_votes_poll_id ON public.poll_votes USING btree (poll_id);


--
-- Name: idx_poll_votes_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_poll_votes_user_id ON public.poll_votes USING btree (user_id);


--
-- Name: idx_polls_post_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_polls_post_id ON public.polls USING btree (post_id);


--
-- Name: idx_post_comments_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_post_comments_created_at ON public.post_comments USING btree (created_at DESC);


--
-- Name: idx_post_comments_parent_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_post_comments_parent_id ON public.post_comments USING btree (parent_id);


--
-- Name: idx_post_comments_post_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_post_comments_post_id ON public.post_comments USING btree (post_id);


--
-- Name: idx_post_comments_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_post_comments_user_id ON public.post_comments USING btree (user_id);


--
-- Name: idx_post_likes_post_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_post_likes_post_id ON public.post_likes USING btree (post_id);


--
-- Name: idx_post_likes_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_post_likes_user_id ON public.post_likes USING btree (user_id);


--
-- Name: idx_post_media_post_sort; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_post_media_post_sort ON public.post_media USING btree (post_id, sort_order);


--
-- Name: idx_posts_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_posts_created_at ON public.posts USING btree (created_at DESC);


--
-- Name: idx_posts_is_published; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_posts_is_published ON public.posts USING btree (is_published);


--
-- Name: idx_posts_pinned; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_posts_pinned ON public.posts USING btree (is_pinned) WHERE (is_pinned = true);


--
-- Name: idx_posts_product_key_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_posts_product_key_created_at ON public.posts USING btree (product_key, created_at DESC) WHERE (product_key IS NOT NULL);


--
-- Name: idx_posts_tags; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_posts_tags ON public.posts USING gin (tags);


--
-- Name: idx_posts_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_posts_user_id ON public.posts USING btree (user_id);


--
-- Name: idx_posts_webhook_recent_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_posts_webhook_recent_created_at ON public.posts USING btree (created_at DESC) WHERE (((source)::text = 'webhook'::text) AND (is_published = true));


--
-- Name: idx_price_alerts_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_price_alerts_active ON public.price_alerts USING btree (is_active) WHERE (is_active = true);


--
-- Name: idx_price_alerts_product; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_price_alerts_product ON public.price_alerts USING btree (product_price_history_id);


--
-- Name: idx_price_alerts_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_price_alerts_user_id ON public.price_alerts USING btree (user_id);


--
-- Name: idx_price_history_last_checked; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_price_history_last_checked ON public.product_price_history USING btree (last_checked_at);


--
-- Name: idx_price_history_lookup_count; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_price_history_lookup_count ON public.product_price_history USING btree (lookup_count DESC);


--
-- Name: idx_price_history_platform_item; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_price_history_platform_item ON public.product_price_history USING btree (platform, shop_id, item_id);


--
-- Name: idx_price_history_product_url; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_price_history_product_url ON public.product_price_history USING btree (product_url);


--
-- Name: idx_rank_configs_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rank_configs_code ON public.rank_configs USING btree (code);


--
-- Name: idx_rank_configs_min_orders; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rank_configs_min_orders ON public.rank_configs USING btree (min_orders);


--
-- Name: idx_referral_referred; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_referral_referred ON public.referral_earnings USING btree (referred_user_id);


--
-- Name: idx_referral_referrer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_referral_referrer ON public.referral_earnings USING btree (referrer_id);


--
-- Name: idx_referral_tiers_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_referral_tiers_active ON public.referral_tiers USING btree (is_active, sort_order) WHERE (is_active = true);


--
-- Name: idx_referral_transaction; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_referral_transaction ON public.referral_earnings USING btree (transaction_id);


--
-- Name: idx_reward_redemptions_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reward_redemptions_created_at ON public.reward_redemptions USING btree (created_at DESC);


--
-- Name: idx_reward_redemptions_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reward_redemptions_status ON public.reward_redemptions USING btree (status);


--
-- Name: idx_reward_redemptions_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reward_redemptions_user_id ON public.reward_redemptions USING btree (user_id);


--
-- Name: idx_rewards_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rewards_active ON public.rewards USING btree (is_active, valid_from, valid_until);


--
-- Name: idx_rewards_featured; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rewards_featured ON public.rewards USING btree (is_featured, sort_order);


--
-- Name: idx_rewards_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rewards_type ON public.rewards USING btree (type);


--
-- Name: idx_saved_products_platform; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_saved_products_platform ON public.saved_products USING btree (platform);


--
-- Name: idx_saved_products_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_saved_products_user_id ON public.saved_products USING btree (user_id);


--
-- Name: idx_security_alerts_severity; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_security_alerts_severity ON public.security_alerts USING btree (severity, is_resolved, created_at DESC);


--
-- Name: idx_security_alerts_unread; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_security_alerts_unread ON public.security_alerts USING btree (is_read, created_at DESC);


--
-- Name: idx_security_events_ip; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_security_events_ip ON public.security_events USING btree (ip_address, created_at DESC);


--
-- Name: idx_security_events_severity; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_security_events_severity ON public.security_events USING btree (severity, resolved, created_at DESC);


--
-- Name: idx_security_events_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_security_events_type ON public.security_events USING btree (event_type, created_at DESC);


--
-- Name: idx_security_events_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_security_events_user ON public.security_events USING btree (user_id, created_at DESC);


--
-- Name: idx_share_deal_conversions_fingerprint; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_share_deal_conversions_fingerprint ON public.share_deal_conversions USING btree (click_fingerprint) WHERE (click_fingerprint IS NOT NULL);


--
-- Name: idx_share_deals_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_share_deals_code ON public.share_deals USING btree (share_code);


--
-- Name: idx_share_deals_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_share_deals_created ON public.share_deals USING btree (created_at);


--
-- Name: idx_share_deals_expires; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_share_deals_expires ON public.share_deals USING btree (expires_at);


--
-- Name: idx_share_deals_item; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_share_deals_item ON public.share_deals USING btree (item_id, shop_id);


--
-- Name: idx_share_deals_sharer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_share_deals_sharer ON public.share_deals USING btree (sharer_user_id);


--
-- Name: idx_share_deals_sharer_fingerprint; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_share_deals_sharer_fingerprint ON public.share_deals USING btree (sharer_fingerprint) WHERE (sharer_fingerprint IS NOT NULL);


--
-- Name: idx_share_deals_short_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_share_deals_short_code ON public.share_deals USING btree (short_code);


--
-- Name: idx_share_deals_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_share_deals_status ON public.share_deals USING btree (status);


--
-- Name: idx_shopee_configs_region; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_shopee_configs_region ON public.shopee_configs USING btree (region);


--
-- Name: idx_shopee_orders_coins_credited; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_shopee_orders_coins_credited ON public.shopee_orders USING btree (coins_credited) WHERE (((shopee_status)::text = 'completed'::text) AND (coins_credited = false));


--
-- Name: idx_shopee_orders_order_sn; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_shopee_orders_order_sn ON public.shopee_orders USING btree (order_sn);


--
-- Name: idx_shopee_orders_region; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_shopee_orders_region ON public.shopee_orders USING btree (region);


--
-- Name: idx_shopee_orders_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_shopee_orders_status ON public.shopee_orders USING btree (shopee_status);


--
-- Name: idx_shopee_orders_sub_id1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_shopee_orders_sub_id1 ON public.shopee_orders USING btree (sub_id1);


--
-- Name: idx_shopee_orders_sub_id2; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_shopee_orders_sub_id2 ON public.shopee_orders USING btree (sub_id2);


--
-- Name: idx_shopee_orders_sub_id3; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_shopee_orders_sub_id3 ON public.shopee_orders USING btree (sub_id3);


--
-- Name: idx_shopee_orders_tracking_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_shopee_orders_tracking_id ON public.shopee_orders USING btree (tracking_id);


--
-- Name: idx_shopee_orders_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_shopee_orders_user_id ON public.shopee_orders USING btree (user_id);


--
-- Name: idx_shortened_urls_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_shortened_urls_created_at ON public.shortened_urls USING btree (created_at);


--
-- Name: idx_shortened_urls_short_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_shortened_urls_short_code ON public.shortened_urls USING btree (short_code);


--
-- Name: idx_shortened_urls_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_shortened_urls_user_id ON public.shortened_urls USING btree (user_id);


--
-- Name: idx_staff_permissions_module; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_staff_permissions_module ON public.staff_permissions USING btree (module);


--
-- Name: idx_staff_permissions_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_staff_permissions_user ON public.staff_permissions USING btree (user_id);


--
-- Name: idx_sub_partner; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_sub_partner ON public.partner_subscriptions USING btree (partner_id);


--
-- Name: idx_sub_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_sub_status ON public.partner_subscriptions USING btree (status);


--
-- Name: idx_support_ticket_replies_ticket_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_support_ticket_replies_ticket_id ON public.support_ticket_replies USING btree (ticket_id);


--
-- Name: idx_support_tickets_assigned_to; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_support_tickets_assigned_to ON public.support_tickets USING btree (assigned_to);


--
-- Name: idx_support_tickets_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_support_tickets_category ON public.support_tickets USING btree (category);


--
-- Name: idx_support_tickets_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_support_tickets_created_at ON public.support_tickets USING btree (created_at DESC);


--
-- Name: idx_support_tickets_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_support_tickets_status ON public.support_tickets USING btree (status);


--
-- Name: idx_support_tickets_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_support_tickets_user_id ON public.support_tickets USING btree (user_id);


--
-- Name: idx_telegram_link_codes_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_telegram_link_codes_code ON public.telegram_link_codes USING btree (code);


--
-- Name: idx_telegram_link_codes_telegram_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_telegram_link_codes_telegram_user_id ON public.telegram_link_codes USING btree (telegram_user_id);


--
-- Name: idx_telegram_link_codes_token; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_telegram_link_codes_token ON public.telegram_link_codes USING btree (token);


--
-- Name: idx_telegram_ops_draft_media_draft_sort; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_telegram_ops_draft_media_draft_sort ON public.telegram_ops_draft_media USING btree (draft_id, sort_order);


--
-- Name: idx_telegram_ops_drafts_staff_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_telegram_ops_drafts_staff_created ON public.telegram_ops_drafts USING btree (created_by_staff_user_id, created_at DESC);


--
-- Name: idx_telegram_ops_drafts_user_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_telegram_ops_drafts_user_status ON public.telegram_ops_drafts USING btree (telegram_user_id, status);


--
-- Name: idx_telegram_ops_staff_links_staff_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_telegram_ops_staff_links_staff_user ON public.telegram_ops_staff_links USING btree (staff_user_id);


--
-- Name: idx_tracking_token; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tracking_token ON public.click_tracking USING btree (tracking_token);


--
-- Name: idx_tracking_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tracking_user ON public.click_tracking USING btree (user_id, clicked_at);


--
-- Name: idx_transactions_merchant; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_transactions_merchant ON public.cashback_transactions USING btree (merchant_id, purchase_date);


--
-- Name: idx_transactions_user_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_transactions_user_status ON public.cashback_transactions USING btree (user_id, status);


--
-- Name: idx_url_click_logs_clicked_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_url_click_logs_clicked_at ON public.url_click_logs USING btree (clicked_at);


--
-- Name: idx_url_click_logs_clicker_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_url_click_logs_clicker_user ON public.url_click_logs USING btree (clicker_user_id) WHERE (clicker_user_id IS NOT NULL);


--
-- Name: idx_url_click_logs_fingerprint; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_url_click_logs_fingerprint ON public.url_click_logs USING btree (device_fingerprint) WHERE (device_fingerprint IS NOT NULL);


--
-- Name: idx_url_click_logs_url_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_url_click_logs_url_id ON public.url_click_logs USING btree (url_id);


--
-- Name: idx_url_click_logs_url_id_clicked_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_url_click_logs_url_id_clicked_at ON public.url_click_logs USING btree (url_id, clicked_at);


--
-- Name: idx_user_blocks_blocked; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_blocks_blocked ON public.user_blocks USING btree (blocked_user_id);


--
-- Name: idx_user_blocks_blocker; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_blocks_blocker ON public.user_blocks USING btree (blocker_user_id);


--
-- Name: idx_user_devices_device_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_devices_device_id ON public.user_devices USING btree (device_id);


--
-- Name: idx_user_devices_last_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_devices_last_active ON public.user_devices USING btree (last_active_at DESC);


--
-- Name: idx_user_devices_platform; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_devices_platform ON public.user_devices USING btree (platform);


--
-- Name: idx_user_devices_push_token; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_devices_push_token ON public.user_devices USING btree (push_token) WHERE (push_token IS NOT NULL);


--
-- Name: idx_user_devices_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_devices_user_id ON public.user_devices USING btree (user_id);


--
-- Name: idx_user_referral_tiers_tier; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_referral_tiers_tier ON public.user_referral_tiers USING btree (tier_id);


--
-- Name: idx_user_referral_tiers_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_referral_tiers_user ON public.user_referral_tiers USING btree (user_id) WHERE (is_current = true);


--
-- Name: idx_user_sessions_active; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_sessions_active ON public.user_sessions USING btree (user_id, is_revoked) WHERE (is_revoked = false);


--
-- Name: idx_user_sessions_jti; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_sessions_jti ON public.user_sessions USING btree (jti);


--
-- Name: idx_user_sessions_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_sessions_user_id ON public.user_sessions USING btree (user_id);


--
-- Name: idx_users_account_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_account_status ON public.users USING btree (account_status);


--
-- Name: idx_users_api_token; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_api_token ON public.users USING btree (api_token);


--
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_email ON public.users USING btree (email);


--
-- Name: idx_users_facebook_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_facebook_id ON public.users USING btree (facebook_id);


--
-- Name: idx_users_google_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_google_id ON public.users USING btree (google_id);


--
-- Name: idx_users_rank_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_rank_code ON public.users USING btree (rank_code);


--
-- Name: idx_users_referral_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_referral_code ON public.users USING btree (referral_code);


--
-- Name: idx_users_role; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_role ON public.users USING btree (role);


--
-- Name: idx_users_telegram_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_telegram_id ON public.users USING btree (telegram_id);


--
-- Name: idx_users_total_orders; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_users_total_orders ON public.users USING btree (total_orders);


--
-- Name: idx_withdrawals_user_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_withdrawals_user_status ON public.withdrawal_requests USING btree (user_id, status);


--
-- Name: cashback_transactions trg_update_user_rank; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_update_user_rank AFTER INSERT OR UPDATE ON public.cashback_transactions FOR EACH ROW EXECUTE FUNCTION public.trigger_update_user_rank();


--
-- Name: cms_careers trigger_cms_careers_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_cms_careers_updated BEFORE UPDATE ON public.cms_careers FOR EACH ROW EXECUTE FUNCTION public.update_cms_timestamp();


--
-- Name: cms_contacts trigger_cms_contacts_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_cms_contacts_updated BEFORE UPDATE ON public.cms_contacts FOR EACH ROW EXECUTE FUNCTION public.update_cms_timestamp();


--
-- Name: cms_faqs trigger_cms_faqs_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_cms_faqs_updated BEFORE UPDATE ON public.cms_faqs FOR EACH ROW EXECUTE FUNCTION public.update_cms_timestamp();


--
-- Name: cms_posts trigger_cms_posts_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_cms_posts_updated BEFORE UPDATE ON public.cms_posts FOR EACH ROW EXECUTE FUNCTION public.update_cms_timestamp();


--
-- Name: cms_settings trigger_cms_settings_updated; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_cms_settings_updated BEFORE UPDATE ON public.cms_settings FOR EACH ROW EXECUTE FUNCTION public.update_cms_timestamp();


--
-- Name: share_deal_conversions trigger_conversions_timestamp; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_conversions_timestamp BEFORE UPDATE ON public.share_deal_conversions FOR EACH ROW EXECUTE FUNCTION public.update_share_deals_timestamp();


--
-- Name: security_events trigger_create_security_alert; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_create_security_alert AFTER INSERT OR UPDATE ON public.security_events FOR EACH ROW EXECUTE FUNCTION public.create_security_alert();


--
-- Name: media trigger_media_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_media_updated_at BEFORE UPDATE ON public.media FOR EACH ROW EXECUTE FUNCTION public.update_media_updated_at();


--
-- Name: rank_configs trigger_rank_configs_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_rank_configs_updated_at BEFORE UPDATE ON public.rank_configs FOR EACH ROW EXECUTE FUNCTION public.update_rank_configs_updated_at();


--
-- Name: share_deals trigger_share_deals_timestamp; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_share_deals_timestamp BEFORE UPDATE ON public.share_deals FOR EACH ROW EXECUTE FUNCTION public.update_share_deals_timestamp();


--
-- Name: bank_accounts trigger_single_default_bank_account; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_single_default_bank_account AFTER INSERT OR UPDATE OF is_default ON public.bank_accounts FOR EACH ROW WHEN ((new.is_default = true)) EXECUTE FUNCTION public.ensure_single_default_bank_account();


--
-- Name: url_click_logs trigger_update_click_count; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_update_click_count AFTER INSERT ON public.url_click_logs FOR EACH ROW EXECUTE FUNCTION public.update_click_count();


--
-- Name: share_deal_conversions trigger_update_share_deal_stats; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_update_share_deal_stats AFTER INSERT OR UPDATE ON public.share_deal_conversions FOR EACH ROW EXECUTE FUNCTION public.update_share_deal_stats();


--
-- Name: accesstrade_conversions accesstrade_conversions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accesstrade_conversions
    ADD CONSTRAINT accesstrade_conversions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- Name: admin_audit_logs admin_audit_logs_admin_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admin_audit_logs
    ADD CONSTRAINT admin_audit_logs_admin_user_id_fkey FOREIGN KEY (admin_user_id) REFERENCES public.users(user_id);


--
-- Name: announcement_comments announcement_comments_announcement_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.announcement_comments
    ADD CONSTRAINT announcement_comments_announcement_id_fkey FOREIGN KEY (announcement_id) REFERENCES public.announcements(id) ON DELETE CASCADE;


--
-- Name: announcement_comments announcement_comments_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.announcement_comments
    ADD CONSTRAINT announcement_comments_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.announcement_comments(id) ON DELETE CASCADE;


--
-- Name: announcement_comments announcement_comments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.announcement_comments
    ADD CONSTRAINT announcement_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: announcement_likes announcement_likes_announcement_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.announcement_likes
    ADD CONSTRAINT announcement_likes_announcement_id_fkey FOREIGN KEY (announcement_id) REFERENCES public.announcements(id) ON DELETE CASCADE;


--
-- Name: announcement_likes announcement_likes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.announcement_likes
    ADD CONSTRAINT announcement_likes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: announcements announcements_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.announcements
    ADD CONSTRAINT announcements_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: approval_workflows approval_workflows_approver_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_workflows
    ADD CONSTRAINT approval_workflows_approver_id_fkey FOREIGN KEY (approver_id) REFERENCES public.users(user_id);


--
-- Name: approval_workflows approval_workflows_requester_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approval_workflows
    ADD CONSTRAINT approval_workflows_requester_id_fkey FOREIGN KEY (requester_id) REFERENCES public.users(user_id);


--
-- Name: bank_accounts bank_accounts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_accounts
    ADD CONSTRAINT bank_accounts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: cashback_offers cashback_offers_merchant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cashback_offers
    ADD CONSTRAINT cashback_offers_merchant_id_fkey FOREIGN KEY (merchant_id) REFERENCES public.merchants(merchant_id);


--
-- Name: cashback_transactions cashback_transactions_click_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cashback_transactions
    ADD CONSTRAINT cashback_transactions_click_id_fkey FOREIGN KEY (click_id) REFERENCES public.click_tracking(click_id);


--
-- Name: cashback_transactions cashback_transactions_merchant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cashback_transactions
    ADD CONSTRAINT cashback_transactions_merchant_id_fkey FOREIGN KEY (merchant_id) REFERENCES public.merchants(merchant_id);


--
-- Name: cashback_transactions cashback_transactions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cashback_transactions
    ADD CONSTRAINT cashback_transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- Name: chat_messages chat_messages_room_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_messages
    ADD CONSTRAINT chat_messages_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.chat_rooms(id) ON DELETE CASCADE;


--
-- Name: chat_messages chat_messages_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_messages
    ADD CONSTRAINT chat_messages_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: chatbot_sessions chatbot_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chatbot_sessions
    ADD CONSTRAINT chatbot_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: click_tracking click_tracking_offer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.click_tracking
    ADD CONSTRAINT click_tracking_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES public.cashback_offers(offer_id);


--
-- Name: click_tracking click_tracking_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.click_tracking
    ADD CONSTRAINT click_tracking_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- Name: cms_contacts cms_contacts_replied_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_contacts
    ADD CONSTRAINT cms_contacts_replied_by_fkey FOREIGN KEY (replied_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: cms_faqs cms_faqs_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_faqs
    ADD CONSTRAINT cms_faqs_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.cms_categories(category_id) ON DELETE SET NULL;


--
-- Name: cms_partnerships cms_partnerships_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_partnerships
    ADD CONSTRAINT cms_partnerships_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: cms_posts cms_posts_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_posts
    ADD CONSTRAINT cms_posts_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: cms_posts cms_posts_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_posts
    ADD CONSTRAINT cms_posts_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.cms_categories(category_id) ON DELETE SET NULL;


--
-- Name: cms_posts cms_posts_featured_image_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cms_posts
    ADD CONSTRAINT cms_posts_featured_image_id_fkey FOREIGN KEY (featured_image_id) REFERENCES public.media(media_id) ON DELETE SET NULL;


--
-- Name: coin_transactions coin_transactions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coin_transactions
    ADD CONSTRAINT coin_transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: collection_items collection_items_collection_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.collection_items
    ADD CONSTRAINT collection_items_collection_id_fkey FOREIGN KEY (collection_id) REFERENCES public.collections(id) ON DELETE CASCADE;


--
-- Name: collection_items collection_items_saved_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.collection_items
    ADD CONSTRAINT collection_items_saved_product_id_fkey FOREIGN KEY (saved_product_id) REFERENCES public.saved_products(id) ON DELETE CASCADE;


--
-- Name: collections collections_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.collections
    ADD CONSTRAINT collections_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: coupon_claims coupon_claims_coupon_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coupon_claims
    ADD CONSTRAINT coupon_claims_coupon_id_fkey FOREIGN KEY (coupon_id) REFERENCES public.coupons(id) ON DELETE CASCADE;


--
-- Name: coupon_claims coupon_claims_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coupon_claims
    ADD CONSTRAINT coupon_claims_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: coupons coupons_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coupons
    ADD CONSTRAINT coupons_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(category_id) ON DELETE SET NULL;


--
-- Name: coupons coupons_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coupons
    ADD CONSTRAINT coupons_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: coupons coupons_merchant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.coupons
    ADD CONSTRAINT coupons_merchant_id_fkey FOREIGN KEY (merchant_id) REFERENCES public.merchants(merchant_id) ON DELETE SET NULL;


--
-- Name: daily_checkin_clicks daily_checkin_clicks_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_checkin_clicks
    ADD CONSTRAINT daily_checkin_clicks_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- Name: daily_checkins daily_checkins_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_checkins
    ADD CONSTRAINT daily_checkins_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- Name: event_prizes event_prizes_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_prizes
    ADD CONSTRAINT event_prizes_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- Name: facebook_auth facebook_auth_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.facebook_auth
    ADD CONSTRAINT facebook_auth_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: fingerprint_logs fingerprint_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fingerprint_logs
    ADD CONSTRAINT fingerprint_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: moderation_reports fk_moderation_reports_reporter; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.moderation_reports
    ADD CONSTRAINT fk_moderation_reports_reporter FOREIGN KEY (reporter_user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: moderation_reports fk_moderation_reports_reviewed_by; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.moderation_reports
    ADD CONSTRAINT fk_moderation_reports_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: user_blocks fk_user_blocks_blocked; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_blocks
    ADD CONSTRAINT fk_user_blocks_blocked FOREIGN KEY (blocked_user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: user_blocks fk_user_blocks_blocker; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_blocks
    ADD CONSTRAINT fk_user_blocks_blocker FOREIGN KEY (blocker_user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: users fk_users_rank; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT fk_users_rank FOREIGN KEY (rank_code) REFERENCES public.user_ranks(rank_code);


--
-- Name: game_plays game_plays_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.game_plays
    ADD CONSTRAINT game_plays_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- Name: game_plays game_plays_minigame_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.game_plays
    ADD CONSTRAINT game_plays_minigame_id_fkey FOREIGN KEY (minigame_id) REFERENCES public.minigames(id) ON DELETE CASCADE;


--
-- Name: game_plays game_plays_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.game_plays
    ADD CONSTRAINT game_plays_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: ip_blacklist ip_blacklist_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ip_blacklist
    ADD CONSTRAINT ip_blacklist_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(user_id);


--
-- Name: ip_whitelist ip_whitelist_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ip_whitelist
    ADD CONSTRAINT ip_whitelist_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(user_id);


--
-- Name: managed_flash_deals managed_flash_deals_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.managed_flash_deals
    ADD CONSTRAINT managed_flash_deals_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: managed_flash_deals managed_flash_deals_merchant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.managed_flash_deals
    ADD CONSTRAINT managed_flash_deals_merchant_id_fkey FOREIGN KEY (merchant_id) REFERENCES public.merchants(merchant_id) ON DELETE SET NULL;


--
-- Name: media media_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media
    ADD CONSTRAINT media_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: merchants merchants_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.merchants
    ADD CONSTRAINT merchants_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(category_id);


--
-- Name: messenger_link_tokens messenger_link_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messenger_link_tokens
    ADD CONSTRAINT messenger_link_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: minigames minigames_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.minigames
    ADD CONSTRAINT minigames_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- Name: mission_banned_users mission_banned_users_banned_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mission_banned_users
    ADD CONSTRAINT mission_banned_users_banned_by_fkey FOREIGN KEY (banned_by) REFERENCES public.users(user_id);


--
-- Name: mission_banned_users mission_banned_users_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mission_banned_users
    ADD CONSTRAINT mission_banned_users_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- Name: mission_submissions mission_submissions_mission_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mission_submissions
    ADD CONSTRAINT mission_submissions_mission_id_fkey FOREIGN KEY (mission_id) REFERENCES public.missions(mission_id);


--
-- Name: mission_submissions mission_submissions_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mission_submissions
    ADD CONSTRAINT mission_submissions_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.users(user_id);


--
-- Name: mission_submissions mission_submissions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.mission_submissions
    ADD CONSTRAINT mission_submissions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- Name: missions missions_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.missions
    ADD CONSTRAINT missions_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(user_id);


--
-- Name: notification_preferences notification_preferences_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: order_claims order_claims_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_claims
    ADD CONSTRAINT order_claims_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- Name: partner_api_usage partner_api_usage_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_api_usage
    ADD CONSTRAINT partner_api_usage_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.partner_profiles(partner_id);


--
-- Name: partner_creatives partner_creatives_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_creatives
    ADD CONSTRAINT partner_creatives_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.partner_profiles(partner_id) ON DELETE CASCADE;


--
-- Name: partner_extension_logs partner_extension_logs_license_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_extension_logs
    ADD CONSTRAINT partner_extension_logs_license_id_fkey FOREIGN KEY (license_id) REFERENCES public.partner_license_keys(id);


--
-- Name: partner_extension_logs partner_extension_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_extension_logs
    ADD CONSTRAINT partner_extension_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- Name: partner_landing_pages partner_landing_pages_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_landing_pages
    ADD CONSTRAINT partner_landing_pages_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.partner_profiles(partner_id) ON DELETE CASCADE;


--
-- Name: partner_license_keys partner_license_keys_generated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_license_keys
    ADD CONSTRAINT partner_license_keys_generated_by_fkey FOREIGN KEY (generated_by) REFERENCES public.users(user_id);


--
-- Name: partner_license_keys partner_license_keys_plan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_license_keys
    ADD CONSTRAINT partner_license_keys_plan_id_fkey FOREIGN KEY (plan_id) REFERENCES public.partner_extension_plans(id);


--
-- Name: partner_license_keys partner_license_keys_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_license_keys
    ADD CONSTRAINT partner_license_keys_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- Name: partner_profiles partner_profiles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_profiles
    ADD CONSTRAINT partner_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: partner_subscriptions partner_subscriptions_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_subscriptions
    ADD CONSTRAINT partner_subscriptions_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.partner_profiles(partner_id);


--
-- Name: partner_subscriptions partner_subscriptions_payment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_subscriptions
    ADD CONSTRAINT partner_subscriptions_payment_id_fkey FOREIGN KEY (payment_id) REFERENCES public.payment_records(id);


--
-- Name: partner_voucher_usage partner_voucher_usage_partner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_voucher_usage
    ADD CONSTRAINT partner_voucher_usage_partner_id_fkey FOREIGN KEY (partner_id) REFERENCES public.partner_profiles(partner_id);


--
-- Name: partner_voucher_usage partner_voucher_usage_subscription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_voucher_usage
    ADD CONSTRAINT partner_voucher_usage_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES public.partner_subscriptions(subscription_id);


--
-- Name: partner_voucher_usage partner_voucher_usage_voucher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_voucher_usage
    ADD CONSTRAINT partner_voucher_usage_voucher_id_fkey FOREIGN KEY (voucher_id) REFERENCES public.partner_vouchers(id);


--
-- Name: partner_vouchers partner_vouchers_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_vouchers
    ADD CONSTRAINT partner_vouchers_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(user_id);


--
-- Name: payment_records payment_records_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_records
    ADD CONSTRAINT payment_records_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: poll_options poll_options_poll_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.poll_options
    ADD CONSTRAINT poll_options_poll_id_fkey FOREIGN KEY (poll_id) REFERENCES public.polls(id) ON DELETE CASCADE;


--
-- Name: poll_votes poll_votes_option_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.poll_votes
    ADD CONSTRAINT poll_votes_option_id_fkey FOREIGN KEY (option_id) REFERENCES public.poll_options(id) ON DELETE CASCADE;


--
-- Name: poll_votes poll_votes_poll_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.poll_votes
    ADD CONSTRAINT poll_votes_poll_id_fkey FOREIGN KEY (poll_id) REFERENCES public.polls(id) ON DELETE CASCADE;


--
-- Name: poll_votes poll_votes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.poll_votes
    ADD CONSTRAINT poll_votes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: polls polls_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls
    ADD CONSTRAINT polls_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.posts(id) ON DELETE CASCADE;


--
-- Name: post_comments post_comments_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_comments
    ADD CONSTRAINT post_comments_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.post_comments(id) ON DELETE CASCADE;


--
-- Name: post_comments post_comments_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_comments
    ADD CONSTRAINT post_comments_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.posts(id) ON DELETE CASCADE;


--
-- Name: post_comments post_comments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_comments
    ADD CONSTRAINT post_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: post_likes post_likes_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_likes
    ADD CONSTRAINT post_likes_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.posts(id) ON DELETE CASCADE;


--
-- Name: post_likes post_likes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_likes
    ADD CONSTRAINT post_likes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: post_media post_media_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.post_media
    ADD CONSTRAINT post_media_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.posts(id) ON DELETE CASCADE;


--
-- Name: posts posts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.posts
    ADD CONSTRAINT posts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: price_alerts price_alerts_product_price_history_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.price_alerts
    ADD CONSTRAINT price_alerts_product_price_history_id_fkey FOREIGN KEY (product_price_history_id) REFERENCES public.product_price_history(id) ON DELETE SET NULL;


--
-- Name: price_alerts price_alerts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.price_alerts
    ADD CONSTRAINT price_alerts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: referral_earnings referral_earnings_referred_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referral_earnings
    ADD CONSTRAINT referral_earnings_referred_user_id_fkey FOREIGN KEY (referred_user_id) REFERENCES public.users(user_id);


--
-- Name: referral_earnings referral_earnings_referrer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referral_earnings
    ADD CONSTRAINT referral_earnings_referrer_id_fkey FOREIGN KEY (referrer_id) REFERENCES public.users(user_id);


--
-- Name: referral_earnings referral_earnings_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.referral_earnings
    ADD CONSTRAINT referral_earnings_transaction_id_fkey FOREIGN KEY (transaction_id) REFERENCES public.cashback_transactions(transaction_id);


--
-- Name: reward_redemptions reward_redemptions_reward_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reward_redemptions
    ADD CONSTRAINT reward_redemptions_reward_id_fkey FOREIGN KEY (reward_id) REFERENCES public.rewards(id) ON DELETE CASCADE;


--
-- Name: reward_redemptions reward_redemptions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reward_redemptions
    ADD CONSTRAINT reward_redemptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: saved_products saved_products_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_products
    ADD CONSTRAINT saved_products_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: security_alerts security_alerts_resolved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.security_alerts
    ADD CONSTRAINT security_alerts_resolved_by_fkey FOREIGN KEY (resolved_by) REFERENCES public.users(user_id);


--
-- Name: security_events security_events_resolved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.security_events
    ADD CONSTRAINT security_events_resolved_by_fkey FOREIGN KEY (resolved_by) REFERENCES public.users(user_id);


--
-- Name: security_events security_events_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.security_events
    ADD CONSTRAINT security_events_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: share_deal_conversions share_deal_conversions_buyer_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.share_deal_conversions
    ADD CONSTRAINT share_deal_conversions_buyer_user_id_fkey FOREIGN KEY (buyer_user_id) REFERENCES public.users(user_id);


--
-- Name: share_deal_conversions share_deal_conversions_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.share_deal_conversions
    ADD CONSTRAINT share_deal_conversions_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.users(user_id);


--
-- Name: share_deal_conversions share_deal_conversions_share_deal_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.share_deal_conversions
    ADD CONSTRAINT share_deal_conversions_share_deal_id_fkey FOREIGN KEY (share_deal_id) REFERENCES public.share_deals(id) ON DELETE CASCADE;


--
-- Name: share_deal_leaderboard share_deal_leaderboard_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.share_deal_leaderboard
    ADD CONSTRAINT share_deal_leaderboard_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: share_deals share_deals_sharer_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.share_deals
    ADD CONSTRAINT share_deals_sharer_user_id_fkey FOREIGN KEY (sharer_user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: share_deals share_deals_short_url_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.share_deals
    ADD CONSTRAINT share_deals_short_url_id_fkey FOREIGN KEY (short_url_id) REFERENCES public.shortened_urls(url_id) ON DELETE SET NULL;


--
-- Name: shopee_lb_daily_summary shopee_lb_daily_summary_snapshot_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_lb_daily_summary
    ADD CONSTRAINT shopee_lb_daily_summary_snapshot_id_fkey FOREIGN KEY (snapshot_id) REFERENCES public.shopee_lb_snapshots(id);


--
-- Name: shopee_lb_products shopee_lb_products_snapshot_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_lb_products
    ADD CONSTRAINT shopee_lb_products_snapshot_id_fkey FOREIGN KEY (snapshot_id) REFERENCES public.shopee_lb_snapshots(id) ON DELETE CASCADE;


--
-- Name: shopee_lb_snapshots shopee_lb_snapshots_submitted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_lb_snapshots
    ADD CONSTRAINT shopee_lb_snapshots_submitted_by_fkey FOREIGN KEY (submitted_by) REFERENCES public.users(user_id);


--
-- Name: shopee_orders shopee_orders_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_orders
    ADD CONSTRAINT shopee_orders_transaction_id_fkey FOREIGN KEY (transaction_id) REFERENCES public.cashback_transactions(transaction_id);


--
-- Name: shopee_orders shopee_orders_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shopee_orders
    ADD CONSTRAINT shopee_orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- Name: shortened_urls shortened_urls_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shortened_urls
    ADD CONSTRAINT shortened_urls_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: staff_permissions staff_permissions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_permissions
    ADD CONSTRAINT staff_permissions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: support_ticket_replies support_ticket_replies_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_ticket_replies
    ADD CONSTRAINT support_ticket_replies_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.support_tickets(id) ON DELETE CASCADE;


--
-- Name: support_ticket_replies support_ticket_replies_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_ticket_replies
    ADD CONSTRAINT support_ticket_replies_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: support_tickets support_tickets_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT support_tickets_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: support_tickets support_tickets_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT support_tickets_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: telegram_ops_draft_media telegram_ops_draft_media_draft_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_ops_draft_media
    ADD CONSTRAINT telegram_ops_draft_media_draft_id_fkey FOREIGN KEY (draft_id) REFERENCES public.telegram_ops_drafts(id) ON DELETE CASCADE;


--
-- Name: telegram_ops_drafts telegram_ops_drafts_created_by_staff_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_ops_drafts
    ADD CONSTRAINT telegram_ops_drafts_created_by_staff_user_id_fkey FOREIGN KEY (created_by_staff_user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: telegram_ops_drafts telegram_ops_drafts_published_announcement_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_ops_drafts
    ADD CONSTRAINT telegram_ops_drafts_published_announcement_id_fkey FOREIGN KEY (published_announcement_id) REFERENCES public.announcements(id) ON DELETE SET NULL;


--
-- Name: telegram_ops_drafts telegram_ops_drafts_published_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_ops_drafts
    ADD CONSTRAINT telegram_ops_drafts_published_post_id_fkey FOREIGN KEY (published_post_id) REFERENCES public.posts(id) ON DELETE SET NULL;


--
-- Name: telegram_ops_staff_links telegram_ops_staff_links_created_by_admin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_ops_staff_links
    ADD CONSTRAINT telegram_ops_staff_links_created_by_admin_id_fkey FOREIGN KEY (created_by_admin_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: telegram_ops_staff_links telegram_ops_staff_links_staff_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.telegram_ops_staff_links
    ADD CONSTRAINT telegram_ops_staff_links_staff_user_id_fkey FOREIGN KEY (staff_user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: url_click_logs url_click_logs_clicker_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.url_click_logs
    ADD CONSTRAINT url_click_logs_clicker_user_id_fkey FOREIGN KEY (clicker_user_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: url_click_logs url_click_logs_url_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.url_click_logs
    ADD CONSTRAINT url_click_logs_url_id_fkey FOREIGN KEY (url_id) REFERENCES public.shortened_urls(url_id) ON DELETE CASCADE;


--
-- Name: user_devices user_devices_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_devices
    ADD CONSTRAINT user_devices_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: user_login_history user_login_history_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_login_history
    ADD CONSTRAINT user_login_history_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: user_mfa_settings user_mfa_settings_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_mfa_settings
    ADD CONSTRAINT user_mfa_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: user_notifications user_notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_notifications
    ADD CONSTRAINT user_notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- Name: user_referral_tiers user_referral_tiers_tier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_referral_tiers
    ADD CONSTRAINT user_referral_tiers_tier_id_fkey FOREIGN KEY (tier_id) REFERENCES public.referral_tiers(id) ON DELETE CASCADE;


--
-- Name: user_referral_tiers user_referral_tiers_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_referral_tiers
    ADD CONSTRAINT user_referral_tiers_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: user_sessions user_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: users users_referred_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_referred_by_fkey FOREIGN KEY (referred_by) REFERENCES public.users(user_id);


--
-- Name: withdrawal_requests withdrawal_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.withdrawal_requests
    ADD CONSTRAINT withdrawal_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id);


--
-- PostgreSQL database dump complete
--

\unrestrict FBn66e0gS6LROB3ihrcPW2udMdq5ObIb9btvKchLR7uZ92u4uXvaalFEpTDLVRD

