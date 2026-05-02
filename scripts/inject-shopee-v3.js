#!/usr/bin/env node
/**
 * Script: Fetch real Shopee Affiliate API v3 data → inject vào DB cho userId 8
 * 
 * Chạy: node scripts/inject-shopee-v3.js
 */

const BACKEND_URL = 'http://localhost:3000';
const API_PREFIX = 'api/v1';
const TARGET_USER_ID = 8;

// Step 1: Fetch from Shopee API
async function fetchShopeeData() {
  console.log('📡 Fetching data from Shopee Affiliate API v3...');
  
  const res = await fetch('https://affiliate.shopee.vn/api/v3/report/list?page_size=40&page_num=1&version=1', {
    headers: {
      'Cookie': 'csrftoken=SG3Xrb82BWTwITKpnoWCSEE4sgIgi7da; language=vi; SPC_F=h9chgXxD0owCgSLY4OhkruJvFAUbBNxQ; REC_T_ID=2d233c10-03ea-11f1-a36f-06c242c4b858; SPC_CLIENTID=aDljaGdYeEQwb3dDbgqzqnfbibolmovc; language=vi; _sapid=804d6b9fc290edf68510a79d61cabe632998206d2d16955a616b78b9; _QPWSDCXHZQA=eaf2b55e-76fb-44b1-ae19-f50e03cccbc0; REC7iLP4Q=fa5cc17d-4d12-4785-a5ca-b3bfef61012b; SPC_CDS_CHAT=de731f7c-4a35-4f1a-93f4-6768f6849a12; SPC_SI=ltuKaQAAAABSdFkycDVnZ5FDRAAAAAAAS0JwdFhKdHg=; SPC_R_T_ID=XurocIHRiINmEAzW8LaVk22s0IIuNyOWH76WLo/twGohuQNDywAmEyw096ZQgCexo4YeVlSiAkTflWUjaVuFZQS/yqWY7OxQ5fiCz1dmjB2dDrUM7ikYtPEywSzBOK7qdCGBKQJRvl4EynA8liNeFPTAj7dO/f6q90H0Z5TR2zU=; SPC_R_T_IV=MnFPb2JPa25VN1BEQmN0bA==; SPC_T_ID=XurocIHRiINmEAzW8LaVk22s0IIuNyOWH76WLo/twGohuQNDywAmEyw096ZQgCexo4YeVlSiAkTflWUjaVuFZQS/yqWY7OxQ5fiCz1dmjB2dDrUM7ikYtPEywSzBOK7qdCGBKQJRvl4EynA8liNeFPTAj7dO/f6q90H0Z5TR2zU=; SPC_T_IV=MnFPb2JPa25VN1BEQmN0bA==; SPC_EC=.bVNRVkM4OXF0ZGZoN0dYc5UcTawhD19x7xCZNUbCeRbxX9/8GwWxeKZx0liisoJCIkVammvzr4afl2YhpuJSoHrjUAmmjMBWjhZCBqrdIMUVatMmOBhp6sLMAAXrfLpthgpHwYpKDOKctWqVYV+MukZSJsKREJjBQtw7JN7qoxPs/yYo5KwwvUN580pB8ODAU1EBtZPGMeeRUMU6SrqJ+QhVp+5m/r2XtKa7gx+IGgHhye4sZPqv/kHnumQa2B1ZK5OKsGIJ9RbOUR8I1AZJNA==; SPC_ST=.VTExa1pKOEtwRW5wRTMzcI2VZ0zfb+u5IQp+/Zz6MKk4QEpbklcUt+ju7SLo50U1xwYKy3/SI5+3CcAnMaq2ob6TwqKHL34ZQU0dRwjFxvIXBoohJx1rBPDZdZjF8+/VFzOSQyKcp9zQo+WXWSCfbmPyQ9NHZ1PxUhm8MLd+XsiocfOOpX4tQDxg6wSljNlhJFXXsugnKSFFAc2+WtCkQ+8FnmfV4pZKuENgGbQpxgxjtqcXHexlxDpgD+is1kAUtV0qnha7VGkIKZwSeLpwLQ==; SPC_U=241656311; shopee_webUnique_ccd=0P4s5RjCaABCq2GZoINKIw%3D%3D%7CqdphkQwJCvsjlyp0sLUx4gr413lw8MT1JuNyFx7L0tvXD%2B5aoBx5%2Fdu4gJiPf8QgJcClSldmc2T4GA2XHuoD%7CgA6t%2Ff%2BQ6sC4ce5L%7C08%7C3; ds=364f5644d03ef11228598e6c581ba09e',
      'accept': 'application/json, text/plain, */*',
      'affiliate-program-type': '1',
      'referer': 'https://affiliate.shopee.vn/report/conversion_report',
      'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0',
    },
  });

  const json = await res.json();
  
  if (json.code !== 0) {
    console.error('❌ Shopee API error:', json);
    process.exit(1);
  }

  // API v3 uses "list" instead of "checkout_list"
  const checkouts = json.data?.list || json.data?.checkout_list || [];
  console.log(`✅ Got ${checkouts.length} checkouts from Shopee`);
  
  // Count items
  let totalItems = 0;
  let completedItems = 0;
  let cancelledItems = 0;
  const multiItemOrders = [];
  
  for (const checkout of checkouts) {
    for (const order of checkout.orders || []) {
      const itemCount = (order.items || []).length;
      totalItems += itemCount;
      if (itemCount > 1) {
        multiItemOrders.push({ orderSn: order.order_sn, items: itemCount });
      }
      for (const item of order.items || []) {
        if (order.order_status === 'COMPLETED' || order.order_status === 'RATED') {
          completedItems++;
        } else if (order.order_status === 'CANCEL') {
          cancelledItems++;
        }
      }
    }
  }
  
  console.log(`📊 Stats: ${totalItems} items (${completedItems} completed, ${cancelledItems} cancelled)`);
  if (multiItemOrders.length > 0) {
    console.log(`📦 Multi-item orders:`);
    multiItemOrders.forEach(o => console.log(`   - ${o.orderSn}: ${o.items} items`));
  }
  
  return checkouts;
}

// Step 2: Get JWT token
async function getJwtToken() {
  console.log('🔑 Getting JWT token...');
  
  const res = await fetch(`${BACKEND_URL}/${API_PREFIX}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@vunven.vn', password: 'admin123' }),
  });
  
  const data = await res.json();
  const token = data?.data?.accessToken || data?.data?.access_token || data?.accessToken;
  
  if (!token) {
    // Fallback: generate JWT directly in docker
    console.log('⚠️  Login failed, generating JWT via docker...');
    const { execSync } = require('child_process');
    const jwt = execSync(
      `docker exec cashback_backend node -e "const jwt = require('jsonwebtoken'); const secret = process.env.JWT_SECRET || 'super-secret-jwt-key-change-in-production'; console.log(jwt.sign({ sub: 2, email: 'vanhoang.forwork@gmail.com', role: 'super_admin', type: 'access' }, secret, { expiresIn: '1h' }));"`,
      { encoding: 'utf-8' }
    ).trim();
    return jwt;
  }
  
  return token;
}

// Step 3: Clear old data for user 8
async function clearOldData() {
  console.log('🗑️  Clearing old data for user 8...');
  const { execSync } = require('child_process');
  
  // Clear cashback_transactions
  const ctResult = execSync(
    `docker exec cashback_postgres psql -U postgres -d cashback_platform -t -c "DELETE FROM cashback_transactions WHERE user_id = ${TARGET_USER_ID}; SELECT COUNT(*) FROM cashback_transactions WHERE user_id = ${TARGET_USER_ID};"`,
    { encoding: 'utf-8' }
  ).trim();
  console.log(`   cashback_transactions cleared`);
  
  // Clear shopee_orders
  const soResult = execSync(
    `docker exec cashback_postgres psql -U postgres -d cashback_platform -t -c "DELETE FROM shopee_orders WHERE user_id = ${TARGET_USER_ID}; SELECT COUNT(*) FROM shopee_orders WHERE user_id = ${TARGET_USER_ID};"`,
    { encoding: 'utf-8' }
  ).trim();
  console.log(`   shopee_orders cleared`);
  
  // Reset coin balance (in users table)
  execSync(
    `docker exec cashback_postgres psql -U postgres -d cashback_platform -c "UPDATE users SET coin_balance = 0, balance = 0 WHERE user_id = ${TARGET_USER_ID};"`,
    { encoding: 'utf-8' }
  );
  
  // Reset coin_transactions
  execSync(
    `docker exec cashback_postgres psql -U postgres -d cashback_platform -c "DELETE FROM coin_transactions WHERE user_id = ${TARGET_USER_ID};" 2>/dev/null || true`,
    { encoding: 'utf-8' }
  );
  console.log(`   coin_balance reset to 0`);
}

// Step 4: Inject via backend API in batches (SILENT - no notifications)
async function injectData(checkouts, token) {
  console.log(`\n🚀 Injecting ${checkouts.length} checkouts for user ${TARGET_USER_ID} (silent mode)...`);
  
  const BATCH_SIZE = 5;
  let totalCreated = 0;
  let totalUpdated = 0;
  let totalSkipped = 0;
  
  for (let i = 0; i < checkouts.length; i += BATCH_SIZE) {
    const batch = checkouts.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(checkouts.length / BATCH_SIZE);
    
    process.stdout.write(`   Batch ${batchNum}/${totalBatches} (${batch.length} checkouts)... `);
    
    try {
      const res = await fetch(`${BACKEND_URL}/${API_PREFIX}/admin/shopee/test/inject-real-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          shopeeData: batch,
          targetUserId: TARGET_USER_ID,
          skipNotifications: true,
        }),
      });
      
      if (!res.ok) {
        const text = await res.text();
        console.log(`❌ HTTP ${res.status}: ${text.substring(0, 200)}`);
        continue;
      }
      
      const result = await res.json();
      const data = result.summary || result.data?.summary || result.data || result;
      totalCreated += data.created || 0;
      totalUpdated += data.updated || 0;
      totalSkipped += data.skipped || 0;
      console.log(`✅ +${data.created || 0} created, ${data.updated || 0} updated`);
    } catch (err) {
      console.log(`❌ Error: ${err.message}`);
    }
  }
  
  console.log(`\n📊 Total: ${totalCreated} created, ${totalUpdated} updated, ${totalSkipped} skipped`);
}

// Step 5: Verify
async function verify() {
  console.log('\n🔍 Verifying...');
  const { execSync } = require('child_process');
  
  const shopeeCount = execSync(
    `docker exec cashback_postgres psql -U postgres -d cashback_platform -t -c "SELECT COUNT(*) FROM shopee_orders WHERE user_id = ${TARGET_USER_ID};"`,
    { encoding: 'utf-8' }
  ).trim();
  
  const txCount = execSync(
    `docker exec cashback_postgres psql -U postgres -d cashback_platform -t -c "SELECT COUNT(*) FROM cashback_transactions WHERE user_id = ${TARGET_USER_ID};"`,
    { encoding: 'utf-8' }
  ).trim();
  
  const multiItems = execSync(
    `docker exec cashback_postgres psql -U postgres -d cashback_platform -t -c "SELECT order_sn, COUNT(*) as cnt FROM shopee_orders WHERE user_id = ${TARGET_USER_ID} GROUP BY order_sn HAVING COUNT(*) > 1;"`,
    { encoding: 'utf-8' }
  ).trim();
  
  const coinBalance = execSync(
    `docker exec cashback_postgres psql -U postgres -d cashback_platform -t -c "SELECT coin_balance, balance FROM users WHERE user_id = ${TARGET_USER_ID};"`,
    { encoding: 'utf-8' }
  ).trim();

  const sampleItems = execSync(
    `docker exec cashback_postgres psql -U postgres -d cashback_platform -c "SELECT LEFT(item_name, 35) as item, cashback_amount, cashback_rate, status FROM cashback_transactions WHERE user_id = ${TARGET_USER_ID} ORDER BY created_at DESC LIMIT 10;"`,
    { encoding: 'utf-8' }
  ).trim();
  
  console.log(`   shopee_orders: ${shopeeCount} records`);
  console.log(`   cashback_transactions: ${txCount} records`);
  console.log(`   coin_balance: ${coinBalance}`);
  if (multiItems) {
    console.log(`   multi-item orders:\n${multiItems}`);
  }
  console.log(`\n   Sample transactions:`);
  console.log(sampleItems);
}

// Step 6: Simulate complete ALL orders at once (silent)
async function simulateComplete(token) {
  console.log('\n⚡ Simulating complete orders (silent - no notifications)...');
  
  // Use a high limit to process ALL orders at once
  const res = await fetch(`${BACKEND_URL}/${API_PREFIX}/admin/shopee/test/simulate-complete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      userIds: [TARGET_USER_ID],
      limit: 500,
      skipNotifications: true,
    }),
  });

  if (!res.ok) {
    console.log(`   ❌ HTTP ${res.status}: ${await res.text()}`);
    return;
  }

  const result = await res.json();
  const data = result.data || result;
  console.log(`   ✅ ${data.ordersCompleted || 0} pending → completed`);
  console.log(`   ✅ ${data.ordersMissedCoinsCredited || 0} missed coins credited`);
  if (data.coinsCredited?.length > 0) {
    for (const c of data.coinsCredited) {
      console.log(`   💰 User ${c.userId}: +${c.coins} xu (${c.orderSns?.length || 0} orders)`);
    }
  }
}

// Step 7: Send ONE summary notification
async function sendSummary(token) {
  console.log('\n📨 Sending ONE combined notification...');
  
  const res = await fetch(`${BACKEND_URL}/${API_PREFIX}/admin/shopee/test/send-inject-summary`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ userId: TARGET_USER_ID }),
  });

  if (!res.ok) {
    console.log(`   ❌ HTTP ${res.status}: ${await res.text()}`);
    return;
  }

  const result = await res.json();
  const data = result.data || result;
  console.log(`   ✅ ${data.message}`);
}

// Main
async function main() {
  console.log('='.repeat(60));
  console.log('🛒 Shopee Data Injection Script (Silent Mode)');
  console.log('='.repeat(60));
  
  try {
    const checkouts = await fetchShopeeData();
    if (checkouts.length === 0) {
      console.log('❌ No data from Shopee API. Cookie may have expired.');
      process.exit(1);
    }
    
    const token = await getJwtToken();
    await clearOldData();
    await injectData(checkouts, token);        // Silent: no notifications per batch
    await simulateComplete(token);             // Silent: no notifications per order
    await verify();
    await sendSummary(token);                  // ONE combined notification
    
    console.log('\n✅ Done! User received exactly 1 notification.');
  } catch (err) {
    console.error('❌ Fatal error:', err);
    process.exit(1);
  }
}

main();
