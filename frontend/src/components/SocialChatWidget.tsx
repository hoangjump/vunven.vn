'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/lib/store';
import { 
  socialFeedService, 
  chatZonesService, 
  Post, 
  PostComment, 
  ChatRoom, 
  ChatMessage 
} from '@/lib/api';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import { uploadToCatbox } from '@/lib/media';
import {
  MessageCircle,
  Users,
  Heart,
  Send,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  Loader2,
  Image as ImageIcon,
  Play,
  BarChart2,
  Pin,
  Reply,
  X,
  ZoomIn,
  Download,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { getApiBaseUrl, getApiOrigin } from '@/lib/utils';

const API_URL = getApiBaseUrl();
const WS_URL = getApiOrigin().replace(/^http/, 'ws');

/**
 * Render text with clickable links
 */
const URL_LINK_REGEX = /(https?:\/\/[^\s<>"'{}|\\^`\[\])(,]+)/gi;

function renderTextWithLinks(text: string): React.ReactNode {
  if (!text) return null;

  const parts = text.split(URL_LINK_REGEX);
  if (parts.length === 1) return text;

  return parts.map((part, i) => {
    if (URL_LINK_REGEX.test(part)) {
      URL_LINK_REGEX.lastIndex = 0;
      const displayUrl = part.length > 50 ? part.substring(0, 47) + '...' : part;
      return (
        <a
          key={i}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-700 underline underline-offset-2 break-all"
          onClick={(e) => e.stopPropagation()}
        >
          {displayUrl}
        </a>
      );
    }
    return part;
  });
}

interface SocialChatWidgetProps {
  className?: string;
  fullscreen?: boolean;
}

export default function SocialChatWidget({ className = '', fullscreen = false }: SocialChatWidgetProps) {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'feed' | 'chat'>('feed');
  const [isExpanded, setIsExpanded] = useState(true);
  
  // Social Feed State
  const [posts, setPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [expandedPosts, setExpandedPosts] = useState<Set<string>>(new Set());
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<PostComment | null>(null);
  
  // Chat State
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<number>(0);
  const [isConnected, setIsConnected] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const imageInputRef = useRef<HTMLInputElement>(null);
  
  // Socket refs
  const feedSocketRef = useRef<Socket | null>(null);
  const chatSocketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const formatTime = (date: string) => {
    return formatDistanceToNow(new Date(date), { addSuffix: true, locale: vi });
  };

  // ─── Data Loading ──────────────────────────────────────────

  useEffect(() => {
    const loadFeed = async () => {
      try {
        const res = await socialFeedService.getFeed({ limit: 20 });
        if (res.success && res.data) {
          const postsData = Array.isArray(res.data) ? res.data : (res.data.posts || res.data);
          setPosts(Array.isArray(postsData) ? postsData : []);
        }
      } catch (err) {
        console.error('Failed to load feed:', err);
      } finally {
        setLoadingPosts(false);
      }
    };
    loadFeed();
  }, []);

  useEffect(() => {
    const loadRooms = async () => {
      try {
        const res = await chatZonesService.getRooms();
        if (res.success && res.data) {
          setRooms(res.data);
        }
      } catch (err) {
        console.error('Failed to load rooms:', err);
      }
    };
    loadRooms();
  }, []);

  // ─── WebSocket: Feed ──────────────────────────────────────

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    const socket = io(`${WS_URL}/social-feed`, {
      query: { token },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      socket.emit('subscribeFeed');
    });

    socket.on('newPost', (post: Post) => {
      setPosts(prev => [post, ...prev]);
    });

    socket.on('likeUpdate', ({ postId, likesCount }: { postId: string; likesCount: number }) => {
      setPosts(prev => prev.map(p => 
        p.id === postId ? { ...p, likesCount } : p
      ));
    });

    socket.on('newComment', ({ postId, comment }: { postId: string; comment: PostComment }) => {
      if (selectedPost?.id === postId) {
        setComments(prev => [...prev, comment]);
      }
      setPosts(prev => prev.map(p => 
        p.id === postId ? { ...p, commentsCount: p.commentsCount + 1 } : p
      ));
    });

    feedSocketRef.current = socket;

    return () => {
      socket.emit('unsubscribeFeed');
      socket.disconnect();
    };
  }, [selectedPost?.id]);

  // ─── WebSocket: Chat ──────────────────────────────────────

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token || !selectedRoom) return;

    const socket = io(`${WS_URL}/chat`, {
      query: { token },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      setIsConnected(true);
      socket.emit('joinRoom', { roomId: selectedRoom.id });
    });

    socket.on('newMessage', (message: any) => {
      const transformedMessage: ChatMessage = {
        id: String(message.id),
        roomId: String(message.roomId),
        userId: String(message.userId),
        userName: message.userName || message.user?.fullName || 'Anonymous',
        userRole: message.userRole || message.user?.role || 'user',
        userAvatar: message.userAvatar || message.user?.avatar || null,
        content: message.content,
        imageUrl: message.imageUrl || null,
        createdAt: message.createdAt,
      };
      setMessages(prev => [...prev, transformedMessage]);
      scrollToBottom();
    });

    socket.on('userJoined', ({ userId, userName, onlineCount }: any) => {
      setOnlineUsers(onlineCount);
    });

    socket.on('userLeft', ({ userId, onlineCount }: any) => {
      setOnlineUsers(onlineCount);
    });

    socket.on('userTyping', ({ userId, userName }: any) => {
      if (userId !== user?.userId) {
        setTypingUsers(prev => prev.includes(userName) ? prev : [...prev, userName]);
      }
    });

    socket.on('userStoppedTyping', ({ userId }: any) => {
      setTypingUsers(prev => prev.filter(u => u !== userId));
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    chatSocketRef.current = socket;

    return () => {
      socket.emit('leaveRoom', { roomId: selectedRoom.id });
      socket.disconnect();
      setIsConnected(false);
    };
  }, [selectedRoom?.id, user?.userId]);

  useEffect(() => {
    if (!selectedRoom) return;
    
    const loadMessages = async () => {
      setLoadingMessages(true);
      try {
        const res = await chatZonesService.getMessages(selectedRoom.id, { limit: 50 });
        if (res.success && res.data) {
          setMessages(res.data.messages || []);
          scrollToBottom();
        }
      } catch (err) {
        console.error('Failed to load messages:', err);
      } finally {
        setLoadingMessages(false);
      }
    };
    loadMessages();
  }, [selectedRoom?.id]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 100);
  };

  // ─── Handlers ──────────────────────────────────────────────

  const handleLike = async (postId: string) => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      alert('Vui lòng đăng nhập để thích bài viết');
      return;
    }

    const post = posts.find(p => p.id === postId);
    if (!post) return;

    const newIsLiked = !post.isLiked;
    const newLikesCount = newIsLiked 
      ? (post.likesCount || 0) + 1 
      : Math.max((post.likesCount || 0) - 1, 0);

    setPosts(prev => prev.map(p => 
      p.id === postId ? { ...p, isLiked: newIsLiked, likesCount: newLikesCount } : p
    ));

    try {
      const res = await socialFeedService.toggleLike(postId);
      if (res.success && res.data) {
        setPosts(prev => prev.map(p => 
          p.id === postId ? { ...p, isLiked: res.data!.liked, likesCount: res.data!.likesCount } : p
        ));
      }
    } catch (err) {
      console.error('Failed to like:', err);
      setPosts(prev => prev.map(p => 
        p.id === postId ? { ...p, isLiked: post.isLiked, likesCount: post.likesCount } : p
      ));
    }
  };

  const loadComments = async (post: Post) => {
    setSelectedPost(post);
    setLoadingComments(true);
    try {
      const res = await socialFeedService.getComments(post.id, { limit: 50 });
      if (res.success && res.data) {
        setComments(res.data.comments || []);
      }
    } catch (err) {
      console.error('Failed to load comments:', err);
    } finally {
      setLoadingComments(false);
    }
  };

  const handleSendComment = async () => {
    if (!newComment.trim() || !selectedPost) return;

    try {
      const res = await socialFeedService.createComment(selectedPost.id, {
        content: newComment,
        parentId: replyingTo?.id,
      });
      if (res.success && res.data) {
        setComments(prev => [...prev, res.data!]);
        setNewComment('');
        setReplyingTo(null);
      }
    } catch (err) {
      console.error('Failed to send comment:', err);
    }
  };

  const handleSendMessage = () => {
    if ((!newMessage.trim() && !imagePreview) || !chatSocketRef.current || !selectedRoom) return;

    chatSocketRef.current.emit('sendMessage', {
      roomId: selectedRoom.id,
      content: newMessage || undefined,
      imageUrl: imagePreview || undefined,
    });

    setNewMessage('');
    setImagePreview(null);
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Chỉ chấp nhận file ảnh!');
      return;
    }

    if (file.size > 200 * 1024 * 1024) {
      alert('Ảnh quá lớn! Tối đa 200MB');
      return;
    }

    setUploadingImage(true);
    try {
      const url = await uploadToCatbox(file);
      setImagePreview(url);
    } catch (err) {
      console.error('Upload failed:', err);
      alert('Upload ảnh thất bại, vui lòng thử lại!');
    } finally {
      setUploadingImage(false);
    }
    
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  };

  const handleTyping = () => {
    if (!chatSocketRef.current || !selectedRoom) return;

    chatSocketRef.current.emit('startTyping', { roomId: selectedRoom.id });

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      chatSocketRef.current?.emit('stopTyping', { roomId: selectedRoom.id });
    }, 2000);
  };

  const handleVotePoll = async (postId: string, optionId: string) => {
    try {
      const res = await socialFeedService.votePoll(postId, optionId);
      if (res.success && res.data) {
        setPosts(prev => prev.map(p => 
          p.id === postId ? { ...p, poll: res.data } : p
        ));
      }
    } catch (err) {
      console.error('Failed to vote:', err);
    }
  };

  // ─── Role display helpers ─────────────────────────────────

  const roleStyles: Record<string, { label: string; bg: string; text: string; border: string }> = {
    admin: { label: 'Admin', bg: 'bg-red-500', text: 'text-white', border: 'border-red-200' },
    staff: { label: 'Staff', bg: 'bg-blue-500', text: 'text-white', border: 'border-blue-200' },
    employee: { label: 'NV', bg: 'bg-emerald-500', text: 'text-white', border: 'border-emerald-200' },
    bot: { label: 'BOT', bg: 'bg-violet-500', text: 'text-white', border: 'border-violet-200' },
    user: { label: '', bg: '', text: '', border: '' },
  };

  const getAuthorInfo = (post: Post) => {
    const name = post.user?.fullName || post.authorName || 'Ẩn danh';
    const role = post.user?.role || post.authorType || 'user';
    const avatar = post.user?.avatar || post.authorAvatar;
    const roleInfo = roleStyles[role] || roleStyles.user;
    return { name, role, avatar, roleInfo };
  };

  const getRoleInfo = (role?: string) => {
    return roleStyles[role || 'user'] || roleStyles.user;
  };

  // ─── Render: Post Card ────────────────────────────────────

  const renderPost = (post: Post) => {
    const author = getAuthorInfo(post);
    const isExpanded = expandedPosts.has(post.id);
    const hasLongContent = post.content && post.content.length > 150;
    const mediaImages = (post.media?.length
      ? [...post.media].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)).map((item) => item.url)
      : [post.mediaUrl || post.imageUrl].filter(Boolean)) as string[];
    
    return (
      <motion.div
        key={post.id}
        layout
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className={`bg-white ${fullscreen ? 'border-b border-gray-100' : 'rounded-2xl shadow-sm border border-gray-50'} overflow-hidden`}
      >
        {/* Pinned indicator */}
        {post.isPinned && (
          <div className="flex items-center gap-1.5 px-4 pt-2.5 text-orange-500">
            <Pin className="h-3 w-3" />
            <span className="text-[11px] font-semibold">Đã ghim</span>
          </div>
        )}

        {/* Author row */}
        <div className="flex items-center gap-3 px-4 pt-3.5 pb-2">
          <Avatar className="h-10 w-10 ring-2 ring-white shadow-sm">
            <AvatarImage src={author.avatar} />
            <AvatarFallback className="text-sm font-bold bg-gradient-to-br from-orange-400 to-amber-400 text-white">
              {author.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[15px] text-gray-900 truncate">{author.name}</span>
              {author.roleInfo.label && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${author.roleInfo.bg} ${author.roleInfo.text} leading-none`}>
                  {author.roleInfo.label}
                </span>
              )}
            </div>
            <span className="text-xs text-gray-400">{formatTime(post.createdAt)}</span>
          </div>
        </div>

        {/* Content */}
        <div className="px-4 pb-1">
          <div className={`text-[15px] leading-relaxed text-gray-800 whitespace-pre-wrap ${!isExpanded && hasLongContent ? 'line-clamp-3' : ''}`}>
            {renderTextWithLinks(post.content)}
          </div>
          {hasLongContent && (
            <button
              className="text-orange-500 text-sm font-semibold mt-1 hover:text-orange-600 transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                setExpandedPosts(prev => {
                  const next = new Set(prev);
                  if (next.has(post.id)) next.delete(post.id);
                  else next.add(post.id);
                  return next;
                });
              }}
            >
              {isExpanded ? 'Thu gọn' : 'Xem thêm...'}
            </button>
          )}
        </div>

        {/* Media: Image */}
        {mediaImages.length > 0 && (post.contentType === 'image' || post.postType === 'image') && (
          <div className="px-4 py-2">
            {mediaImages.length === 1 ? (
              <div 
                className="relative rounded-xl overflow-hidden cursor-pointer group bg-gray-100"
                onClick={() => setLightboxImage(mediaImages[0])}
              >
                <img 
                  src={mediaImages[0]} 
                  alt="" 
                  className="w-full max-h-80 object-cover transition-transform duration-300 group-hover:scale-[1.02]" 
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 rounded-full p-2.5 backdrop-blur-sm">
                    <ZoomIn className="w-5 h-5 text-white" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5 overflow-hidden rounded-xl bg-gray-100">
                {mediaImages.slice(0, 4).map((url, index) => (
                  <button
                    key={`${url}-${index}`}
                    type="button"
                    className="relative aspect-square overflow-hidden bg-gray-100"
                    onClick={() => setLightboxImage(url)}
                  >
                    <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" />
                    {index === 3 && mediaImages.length > 4 && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-lg font-bold text-white">
                        +{mediaImages.length - 4}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Media: Video */}
        {(post.mediaUrl || post.videoUrl) && (post.contentType === 'video' || post.postType === 'video') && (
          <div className="px-4 py-2">
            <div className="relative bg-gray-900 rounded-xl overflow-hidden flex items-center justify-center h-48 cursor-pointer group">
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
              <div className="relative bg-white/20 backdrop-blur-sm rounded-full p-4 group-hover:bg-white/30 transition-colors">
                <Play className="h-8 w-8 text-white fill-white" />
              </div>
            </div>
          </div>
        )}

        {/* Poll */}
        {post.poll && (
          <div className="px-4 py-2">
            <div className="bg-gradient-to-br from-gray-50 to-orange-50/30 rounded-xl p-4 border border-gray-100">
              <div className="flex items-center gap-2 mb-3">
                <BarChart2 className="h-4 w-4 text-orange-500" />
                <p className="font-bold text-sm text-gray-900">{post.poll.question}</p>
              </div>
              <div className="space-y-2">
                {post.poll.options.map((option) => {
                  const isVoted = post.poll?.userVotedOptionId === option.id;
                  const hasVoted = !!post.poll?.userVotedOptionId;
                  return (
                    <button
                      key={option.id}
                      onClick={() => !hasVoted && handleVotePoll(post.id, option.id)}
                      disabled={hasVoted}
                      className={`w-full text-left p-3 rounded-xl text-sm transition-all relative overflow-hidden ${
                        isVoted
                          ? 'bg-orange-100 border-2 border-orange-400 shadow-sm'
                          : hasVoted
                          ? 'bg-white border border-gray-200'
                          : 'bg-white border border-gray-200 hover:border-orange-300 hover:shadow-sm active:scale-[0.98]'
                      }`}
                    >
                      {hasVoted && (
                        <div 
                          className={`absolute inset-y-0 left-0 transition-all duration-500 ${isVoted ? 'bg-orange-100' : 'bg-gray-50'}`}
                          style={{ width: `${option.percentage}%` }}
                        />
                      )}
                      <div className="relative flex justify-between items-center">
                        <span className={`font-medium ${isVoted ? 'text-orange-700' : 'text-gray-700'}`}>{option.text}</span>
                        {hasVoted && (
                          <span className={`font-bold text-sm ${isVoted ? 'text-orange-600' : 'text-gray-500'}`}>
                            {option.percentage}%
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-gray-400 mt-3 text-center font-medium">
                {post.poll.totalVotes} lượt bình chọn
              </p>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center px-4 py-2.5 gap-1">
          <motion.button
            onClick={() => handleLike(post.id)}
            whileTap={{ scale: 0.9 }}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all ${
              post.isLiked 
                ? 'text-red-500 bg-red-50 hover:bg-red-100' 
                : 'text-gray-500 hover:text-red-500 hover:bg-red-50'
            }`}
          >
            <Heart className={`h-[18px] w-[18px] transition-all ${post.isLiked ? 'fill-current scale-110' : ''}`} />
            {post.likesCount > 0 && <span>{post.likesCount}</span>}
          </motion.button>
          <button
            onClick={() => loadComments(post)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium text-gray-500 hover:text-orange-500 hover:bg-orange-50 transition-all"
          >
            <MessageCircle className="h-[18px] w-[18px]" />
            {post.commentsCount > 0 && <span>{post.commentsCount}</span>}
          </button>
        </div>
      </motion.div>
    );
  };

  // ─── Render: Comment ──────────────────────────────────────

  const renderComment = (comment: PostComment) => (
    <motion.div
      key={comment.id}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex gap-2.5 px-4 py-2.5"
    >
      <Avatar className="h-8 w-8 flex-shrink-0 mt-0.5">
        <AvatarImage src={comment.userAvatar} />
        <AvatarFallback className="text-xs font-bold bg-gradient-to-br from-gray-200 to-gray-300 text-gray-600">
          {comment.userName?.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="bg-gray-100 rounded-2xl rounded-tl-md px-3.5 py-2.5 inline-block max-w-full">
          <span className="font-bold text-[13px] text-gray-900 block">{comment.userName}</span>
          <p className="text-[14px] text-gray-700 mt-0.5 break-words">{renderTextWithLinks(comment.content)}</p>
        </div>
        <div className="flex items-center gap-3 mt-1 ml-2">
          <span className="text-[11px] text-gray-400">{formatTime(comment.createdAt)}</span>
          <button
            onClick={() => setReplyingTo(comment)}
            className="text-[11px] font-bold text-gray-500 hover:text-orange-500 transition-colors"
          >
            Trả lời
          </button>
        </div>
      </div>
    </motion.div>
  );

  // ─── Render: Chat Message ─────────────────────────────────

  const renderMessage = (message: ChatMessage, index: number) => {
    const isMe = message.userId === String(user?.userId);
    const roleInfo = getRoleInfo(message.userRole);
    
    // Check if previous message is from same user (group messages)
    const prevMessage = index > 0 ? messages[index - 1] : null;
    const isSameUser = prevMessage && prevMessage.userId === message.userId;
    const showAvatar = !isSameUser;
    
    if (isMe) {
      // Own message — right aligned, orange bubble
      return (
        <motion.div
          key={message.id}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          className={`flex justify-end px-4 ${showAvatar ? 'pt-3' : 'pt-0.5'}`}
        >
          <div className="max-w-[80%] flex flex-col items-end">
            {showAvatar && (
              <span className="text-[11px] text-gray-400 mb-1 mr-1">Bạn · {formatTime(message.createdAt)}</span>
            )}
            {message.content && (
              <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white px-4 py-2.5 rounded-2xl rounded-br-md shadow-sm">
                <p className="text-[14px] leading-relaxed whitespace-pre-wrap break-words">
                  {renderTextWithLinks(message.content)}
                </p>
              </div>
            )}
            {message.imageUrl && (
              <div className="mt-1 relative group cursor-pointer" onClick={() => setLightboxImage(message.imageUrl || null)}>
                <img 
                  src={message.imageUrl} 
                  alt="" 
                  className="max-w-[240px] max-h-52 rounded-2xl rounded-br-md shadow-sm hover:brightness-95 transition-all"
                  loading="lazy"
                />
              </div>
            )}
          </div>
        </motion.div>
      );
    }

    // Other user — left aligned with avatar
    return (
      <motion.div
        key={message.id}
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        className={`flex items-end gap-2 px-4 ${showAvatar ? 'pt-3' : 'pt-0.5'}`}
      >
        {showAvatar ? (
          <Avatar className="h-8 w-8 flex-shrink-0 shadow-sm">
            <AvatarImage src={message.userAvatar} />
            <AvatarFallback className="text-xs font-bold bg-gradient-to-br from-gray-300 to-gray-400 text-white">
              {message.userName?.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        ) : (
          <div className="w-8 flex-shrink-0" />
        )}
        <div className="max-w-[80%]">
          {showAvatar && (
            <div className="flex items-center gap-1.5 mb-1 ml-1">
              <span className="text-[12px] font-bold text-gray-700">{message.userName}</span>
              {roleInfo.label && (
                <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${roleInfo.bg} ${roleInfo.text} leading-none`}>
                  {roleInfo.label}
                </span>
              )}
              <span className="text-[11px] text-gray-400">{formatTime(message.createdAt)}</span>
            </div>
          )}
          {message.content && (
            <div className="bg-gray-100 px-4 py-2.5 rounded-2xl rounded-bl-md">
              <p className="text-[14px] text-gray-800 leading-relaxed whitespace-pre-wrap break-words">
                {renderTextWithLinks(message.content)}
              </p>
            </div>
          )}
          {message.imageUrl && (
            <div className={`${message.content ? 'mt-1' : ''} relative group cursor-pointer`} onClick={() => setLightboxImage(message.imageUrl || null)}>
              <img 
                src={message.imageUrl} 
                alt="" 
                className="max-w-[240px] max-h-52 rounded-2xl rounded-bl-md shadow-sm hover:brightness-95 transition-all"
                loading="lazy"
              />
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  // ─── Collapsed State ──────────────────────────────────────

  if (!isExpanded && !fullscreen) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className={`${className} rounded-xl border border-gray-200 bg-white shadow-sm`}
        style={{ height: 'auto', minHeight: 'unset' }}
      >
        <button
          onClick={() => setIsExpanded(true)}
          className="group flex w-full items-center justify-between rounded-xl px-4 py-3.5 transition-colors hover:bg-gray-50"
        >
          <div className="flex items-center gap-3">
            <div className="text-left">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-orange-500" />
                <p className="font-semibold text-sm text-gray-900">Cộng đồng</p>
              </div>
              <p className="text-[11px] text-gray-400">Bảng tin & Chat</p>
            </div>
          </div>
          <ChevronDown className="h-4 w-4 text-gray-300 group-hover:text-orange-500 transition-colors" />
        </button>
      </motion.div>
    );
  }

  // ─── Tab Button Component ─────────────────────────────────

  const TabButton = ({ value, icon: Icon, label, badge }: { value: 'feed' | 'chat'; icon: any; label: string; badge?: number }) => (
    <button
      onClick={() => setActiveTab(value)}
      className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-semibold transition-all relative ${
        activeTab === value
          ? 'text-orange-600'
          : 'text-gray-400 hover:text-gray-600'
      }`}
    >
      <Icon className="h-4 w-4" />
      <span>{label}</span>
      {badge && badge > 0 && (
        <span className="px-1.5 py-0.5 text-[10px] font-bold bg-green-500 text-white rounded-full leading-none min-w-[18px] text-center">
          {badge}
        </span>
      )}
      {activeTab === value && (
        <motion.div
          layoutId="activeTab"
          className="absolute bottom-0 left-4 right-4 h-[3px] bg-orange-500 rounded-full"
        />
      )}
    </button>
  );

  // ─── Main Layout ──────────────────────────────────────────

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`bg-white overflow-hidden flex flex-col ${
        fullscreen 
          ? 'h-full border-0' 
          : `rounded-xl border border-gray-200 shadow-sm ${className}`
      }`}
    >
      {/* Header — only in widget mode */}
      {!fullscreen && (
        <div className="flex items-center justify-between border-b border-gray-100 px-4 pb-1 pt-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-orange-500" />
            <span className="font-semibold text-[15px] text-gray-900">Cộng đồng</span>
          </div>
          <button
            onClick={() => setIsExpanded(false)}
            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
            title="Thu gọn"
            aria-label="Thu gọn"
          >
            <ChevronUp className="h-4 w-4 text-gray-400" />
          </button>
        </div>
      )}

      {/* Tabs — clean underline style */}
      <div className={`bg-white border-b border-gray-100 flex ${fullscreen ? 'pt-14' : ''}`}>
        <TabButton value="feed" icon={BarChart2} label="Bảng tin" />
        <TabButton value="chat" icon={MessageCircle} label="Chat" badge={onlineUsers} />
      </div>

      {/* ─── Feed Tab ─── */}
      {activeTab === 'feed' && (
        <div className="flex-1 overflow-hidden flex flex-col bg-gray-50/80">
          <AnimatePresence mode="wait">
            {selectedPost ? (
              /* Comment View */
              <motion.div
                key="comments"
                initial={{ x: '100%', opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: '100%', opacity: 0 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                className="flex-1 flex flex-col overflow-hidden bg-white"
              >
                {/* Comment header */}
                <div className="flex items-center gap-3 px-3 py-3 border-b border-gray-100 bg-white sticky top-0 z-10">
                  <button
                    onClick={() => { setSelectedPost(null); setComments([]); setReplyingTo(null); }}
                    className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                    aria-label="Quay lại"
                  >
                    <ChevronLeft className="h-5 w-5 text-gray-600" />
                  </button>
                  <span className="font-bold text-base text-gray-900">Bình luận</span>
                  {selectedPost.commentsCount > 0 && (
                    <span className="text-sm text-gray-400">({selectedPost.commentsCount})</span>
                  )}
                </div>
                
                <ScrollArea className="flex-1">
                  {/* Original post (compact) */}
                  <div className="border-b border-gray-100">
                    {renderPost(selectedPost)}
                  </div>
                  
                  {/* Comments list */}
                  <div className="py-2">
                    {loadingComments ? (
                      <div className="flex flex-col items-center justify-center py-12">
                        <Loader2 className="h-6 w-6 animate-spin text-orange-400 mb-2" />
                        <span className="text-sm text-gray-400">Đang tải bình luận...</span>
                      </div>
                    ) : comments.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 text-gray-300">
                        <MessageCircle className="h-12 w-12 mb-3 opacity-40" />
                        <p className="text-sm font-medium text-gray-400">Chưa có bình luận nào</p>
                        <p className="text-xs text-gray-300 mt-1">Hãy là người đầu tiên bình luận!</p>
                      </div>
                    ) : (
                      comments.map(renderComment)
                    )}
                  </div>
                </ScrollArea>

                {/* Comment input */}
                <div className="border-t border-gray-100 bg-white p-3">
                  {replyingTo && (
                    <div className="flex items-center justify-between mb-2 px-3 py-2 bg-orange-50 rounded-xl text-xs border border-orange-100">
                      <span className="text-gray-600">
                        <Reply className="h-3 w-3 inline mr-1" />
                        Trả lời <strong className="text-gray-900">{replyingTo.userName}</strong>
                      </span>
                      <button onClick={() => setReplyingTo(null)} className="p-1 hover:bg-orange-100 rounded-full transition-colors" aria-label="Hủy trả lời">
                        <X className="h-3 w-3 text-gray-500" />
                      </button>
                    </div>
                  )}
                  <div className="flex gap-2 items-center">
                    <Avatar className="h-8 w-8 flex-shrink-0">
                      <AvatarImage src={user?.avatar || undefined} />
                      <AvatarFallback className="text-xs font-bold bg-orange-100 text-orange-600">
                        {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 relative">
                      <Input
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="Viết bình luận..."
                        className="text-sm h-10 rounded-full border-gray-200 bg-gray-50 focus:bg-white pr-10"
                        onKeyDown={(e) => e.key === 'Enter' && handleSendComment()}
                      />
                      <button
                        onClick={handleSendComment}
                        disabled={!newComment.trim()}
                        className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full transition-all ${
                          newComment.trim() ? 'text-orange-500 hover:bg-orange-50' : 'text-gray-300'
                        }`}
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              /* Feed list */
              <motion.div
                key="feed"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 overflow-auto"
              >
                <div className={`${fullscreen ? 'max-w-2xl mx-auto' : ''} p-3 space-y-3`}>
                  {loadingPosts ? (
                    <div className="flex flex-col items-center justify-center py-16">
                      <Loader2 className="h-7 w-7 animate-spin text-orange-400 mb-3" />
                      <span className="text-sm text-gray-400">Đang tải bảng tin...</span>
                    </div>
                  ) : posts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-gray-300">
                      <div className="text-5xl mb-4">📝</div>
                      <p className="text-base font-medium text-gray-400">Chưa có bài đăng nào</p>
                      <p className="text-sm text-gray-300 mt-1">Hãy quay lại sau nhé!</p>
                    </div>
                  ) : (
                    posts.map(renderPost)
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* ─── Chat Tab ─── */}
      {activeTab === 'chat' && (
        <div className="flex-1 overflow-hidden flex flex-col">
          <AnimatePresence mode="wait">
            {!selectedRoom ? (
              /* Room List */
              <motion.div
                key="rooms"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 overflow-auto"
              >
                <div className={`${fullscreen ? 'max-w-2xl mx-auto' : ''} p-3 space-y-2`}>
                  {rooms.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-gray-300">
                      <div className="text-5xl mb-4">💬</div>
                      <p className="text-base font-medium text-gray-400">Chưa có phòng chat nào</p>
                    </div>
                  ) : (
                    rooms.map((room) => (
                      <motion.button
                        key={room.id}
                        onClick={() => setSelectedRoom(room)}
                        className="w-full flex items-center gap-3.5 p-3.5 bg-white rounded-2xl border border-gray-100 hover:border-orange-200 hover:shadow-md transition-all text-left group"
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <div className="relative flex-shrink-0">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-100 flex items-center justify-center text-2xl shadow-sm group-hover:shadow transition-shadow">
                            {room.icon || '💬'}
                          </div>
                          <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-white shadow-sm" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="font-bold text-[15px] text-gray-900 truncate block group-hover:text-orange-600 transition-colors">
                            {room.name}
                          </span>
                          <p className="text-sm text-gray-400 truncate mt-0.5">
                            {room.description || 'Nhấn để trò chuyện'}
                          </p>
                        </div>
                        <ChevronLeft className="h-4 w-4 text-gray-300 rotate-180 group-hover:text-orange-400 transition-colors" />
                      </motion.button>
                    ))
                  )}
                </div>
              </motion.div>
            ) : (
              /* Chat Room View */
              <motion.div
                key="chatroom"
                initial={{ x: '100%', opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: '100%', opacity: 0 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                className="flex-1 flex flex-col overflow-hidden"
              >
                {/* Room header */}
                <div className="px-3 py-2.5 border-b border-gray-100 flex items-center gap-3 bg-white">
                  <button
                    onClick={() => { setSelectedRoom(null); setMessages([]); }}
                    className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                    aria-label="Quay lại"
                  >
                    <ChevronLeft className="h-5 w-5 text-gray-600" />
                  </button>
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-100 flex items-center justify-center text-xl">
                    {selectedRoom.icon || '💬'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-gray-900 truncate">{selectedRoom.name}</p>
                    <div className="flex items-center gap-1.5">
                      {isConnected ? (
                        <>
                          <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                          <span className="text-xs text-green-600 font-medium">
                            {onlineUsers > 0 ? `${onlineUsers} online` : 'Đã kết nối'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin text-gray-400" />
                          <span className="text-xs text-gray-400">Đang kết nối...</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-auto bg-white">
                  {loadingMessages ? (
                    <div className="flex flex-col items-center justify-center py-16">
                      <Loader2 className="h-6 w-6 animate-spin text-orange-400 mb-2" />
                      <span className="text-sm text-gray-400">Đang tải tin nhắn...</span>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-gray-300">
                      <div className="text-5xl mb-4">👋</div>
                      <p className="text-sm font-medium text-gray-400">Chưa có tin nhắn nào</p>
                      <p className="text-xs text-gray-300 mt-1">Hãy bắt đầu cuộc trò chuyện!</p>
                    </div>
                  ) : (
                    <div className="pb-2">
                      {messages.map((msg, i) => renderMessage(msg, i))}
                      <div ref={messagesEndRef} className="h-1" />
                    </div>
                  )}
                </div>

                {/* Typing indicator */}
                {typingUsers.length > 0 && (
                  <div className="px-4 py-1.5 text-xs text-gray-500 bg-gray-50 border-t border-gray-100 flex items-center gap-2">
                    <div className="flex gap-0.5">
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                    <span>{typingUsers.join(', ')} đang gõ...</span>
                  </div>
                )}

                {/* Image preview */}
                {imagePreview && (
                  <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
                    <div className="relative inline-block">
                      <img src={imagePreview} alt="Preview" className="h-20 rounded-xl shadow-sm border border-gray-200" />
                      <button
                        onClick={() => setImagePreview(null)}
                        className="absolute -top-2 -right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-md transition-colors"
                        aria-label="Xóa ảnh"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Message input */}
                <div className="p-3 border-t border-gray-100 bg-white">
                  <div className="flex gap-2 items-center">
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageSelect}
                      className="hidden"
                      aria-label="Chọn ảnh"
                    />
                    
                    <button
                      onClick={() => !uploadingImage && imageInputRef.current?.click()}
                      className={`p-2.5 rounded-xl transition-all ${
                        uploadingImage 
                          ? 'text-orange-500 bg-orange-50 animate-pulse' 
                          : 'text-gray-400 hover:text-orange-500 hover:bg-orange-50'
                      }`}
                      title={uploadingImage ? 'Đang upload...' : 'Gửi ảnh'}
                      disabled={uploadingImage}
                    >
                      {uploadingImage ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImageIcon className="h-5 w-5" />}
                    </button>
                    
                    <Input
                      value={newMessage}
                      onChange={(e) => {
                        setNewMessage(e.target.value);
                        handleTyping();
                      }}
                      placeholder="Nhập tin nhắn..."
                      className="text-sm h-10 rounded-full flex-1 border-gray-200 bg-gray-50 focus:bg-white"
                      onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    />
                    <Button 
                      size="sm" 
                      onClick={handleSendMessage} 
                      className="h-10 w-10 p-0 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 shadow-sm"
                      disabled={!newMessage.trim() && !imagePreview}
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* ─── Image Lightbox ─── */}
      <AnimatePresence>
        {lightboxImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 backdrop-blur-md"
            onClick={() => setLightboxImage(null)}
          >
            {/* Top bar */}
            <div className="absolute top-0 left-0 right-0 flex justify-end gap-2 p-4 z-10">
              <a
                href={lightboxImage}
                download
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="p-2.5 bg-white/10 hover:bg-white/20 rounded-full transition-colors backdrop-blur-sm"
                title="Tải ảnh"
              >
                <Download className="w-5 h-5 text-white" />
              </a>
              <button
                onClick={() => setLightboxImage(null)}
                className="p-2.5 bg-white/10 hover:bg-white/20 rounded-full transition-colors backdrop-blur-sm"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Image */}
            <motion.img
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: 'spring', damping: 20 }}
              src={lightboxImage}
              alt="Preview"
              className="max-w-[92vw] max-h-[88vh] object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
