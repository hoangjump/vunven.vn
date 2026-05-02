'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Users, Coins, Gamepad2, ChevronRight } from 'lucide-react';
import { eventsApi, type GameEvent } from '@/lib/events-api';
import Link from 'next/link';
import DailyCheckin from '@/components/DailyCheckin';

export default function EventsHomePage() {
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    eventsApi.getActiveEvents().then((data) => {
      setEvents(data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="text-center py-12">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl md:text-5xl font-bold text-gradient mb-4"
        >
          🎮 Chơi Game, Nhận Hạt Gạo
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-gray-500 text-lg max-w-2xl mx-auto"
        >
          Tham gia sự kiện hấp dẫn, chơi minigame vui nhộn và nhận hạt gạo thưởng miễn phí!
          Đổi hạt gạo lấy quà tặng, voucher mua sắm.
        </motion.p>
      </section>

      {/* Daily Check-in - Mobile only */}
      <section className="block md:hidden">
        <DailyCheckin />
      </section>

      {/* Active Events */}
      <section>
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <Gamepad2 className="w-6 h-6 text-primary-500" />
          Sự kiện đang diễn ra
        </h2>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 bg-gray-100 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Gamepad2 className="w-16 h-16 mx-auto mb-4 opacity-30" />
            <p>Chưa có sự kiện nào. Hãy quay lại sau nhé!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event, index) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Link href={`/events/${event.slug}`}>
                  <div className="group bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100">
                    {/* Banner */}
                    <div className="h-40 bg-gradient-to-br from-primary-400 to-accent relative overflow-hidden">
                      {event.bannerUrl && (
                        <img
                          src={event.bannerUrl}
                          alt={event.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition" />
                      {event.isFeatured && (
                        <span className="absolute top-3 left-3 px-2 py-1 bg-red-500 text-white text-xs font-bold rounded-full">
                          🔥 HOT
                        </span>
                      )}
                    </div>

                    {/* Content */}
                    <div className="p-5">
                      <h3 className="font-bold text-lg mb-2 group-hover:text-primary-500 transition">
                        {event.name}
                      </h3>
                      <p className="text-gray-500 text-sm mb-4 line-clamp-2">
                        {event.shortDescription}
                      </p>

                      <div className="flex items-center gap-4 text-xs text-gray-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(event.endDate).toLocaleDateString('vi-VN')}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {event.totalParticipants} người
                        </span>
                        <span className="flex items-center gap-1">
                          <Coins className="w-3 h-3" />
                          {event.maxPlaysPerDay} lượt/ngày
                        </span>
                      </div>

                      <div className="mt-4 flex items-center text-primary-500 font-medium text-sm group-hover:translate-x-1 transition-transform">
                        Tham gia ngay <ChevronRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* How it works */}
      <section className="py-12">
        <h2 className="text-2xl font-bold text-center mb-8">Cách chơi</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { icon: '🎯', title: 'Chọn sự kiện', desc: 'Chọn sự kiện hoặc minigame bạn muốn tham gia' },
            { icon: '🎮', title: 'Chơi game', desc: 'Vòng quay, cào thẻ, quiz, bắn bóng... và hơn thế nữa' },
            { icon: '🪙', title: 'Nhận hạt gạo', desc: 'Hạt gạo được cộng ngay vào tài khoản Vun Vén của bạn' },
          ].map((step, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="text-center p-6 rounded-2xl bg-white shadow-sm border border-gray-100"
            >
              <div className="text-4xl mb-3">{step.icon}</div>
              <h3 className="font-bold text-lg mb-2">{step.title}</h3>
              <p className="text-gray-500 text-sm">{step.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
