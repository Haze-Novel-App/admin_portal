import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Users, BookOpen, CreditCard, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';

export default function Dashboard() {
  const [stats, setStats] = useState({ users: 0, books: 0, revenue: 0 });
  const [weeklyStats, setWeeklyStats] = useState({ newUsers: 0, newBooks: 0, newRevenue: 0 });
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  const [timeRange, setTimeRange] = useState('7d'); // '7d', '30d', '365d'

  useEffect(() => {
    fetchDashboardData();
  }, [timeRange]);

  async function fetchDashboardData() {
    try {
      setLoading(true);

      // 1. GET TOTAL COUNTS
      const { count: readerCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'reader');
      const { count: authorCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'author');
      const { count: videoCount } = await supabase.from('app_shorts').select('*', { count: 'exact', head: true });
      const { count: bookCount } = await supabase.from('books').select('*', { count: 'exact', head: true });

      // 2. ESTIMATE READING TIME from reading_progress + chapter word counts
      let totalReadMinutes = 0;
      try {
        // Get all reading progress entries with their book's chapters
        const { data: progressData } = await supabase
          .from('reading_progress')
          .select('book_id, last_read_chapter');

        if (progressData && progressData.length > 0) {
          // For each progress entry, get word counts of chapters read
          const bookIds = [...new Set(progressData.map(p => p.book_id))];
          const { data: chaptersData } = await supabase
            .from('chapters')
            .select('book_id, chapter_number, word_count')
            .in('book_id', bookIds);

          if (chaptersData) {
            // Sum word counts of chapters each user has read through
            progressData.forEach(progress => {
              const readChapters = chaptersData.filter(
                c => c.book_id === progress.book_id && c.chapter_number <= (progress.last_read_chapter || 0)
              );
              const wordsRead = readChapters.reduce((sum, c) => sum + (c.word_count || 0), 0);
              totalReadMinutes += wordsRead / 200; // ~200 words per minute
            });
          }
        }
      } catch (e) {
        console.warn('Could not estimate reading time:', e);
      }

      setStats({
        users: (readerCount || 0) + (authorCount || 0),
        books: bookCount || 0,
        revenue: 24500, // Mock revenue data for the UI
      });

      // 3. WEEKLY CHANGES (profiles created in last 7 days for the Stat Cards)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const { data: weekProfiles } = await supabase
        .from('profiles')
        .select('updated_at, role')
        .gte('updated_at', sevenDaysAgo.toISOString());

      const weekReaders = (weekProfiles || []).filter(p => p.role === 'reader').length;
      const weekAuthors = (weekProfiles || []).filter(p => p.role === 'author').length;

      // New books this week
      const { count: newBooksCount } = await supabase
        .from('books')
        .select('*', { count: 'exact', head: true })
        .gte('submitted_at', sevenDaysAgo.toISOString());

      setWeeklyStats({
        newUsers: weekReaders + weekAuthors,
        newBooks: newBooksCount || 0,
        newRevenue: 1250, // Mock weekly revenue
      });

      // 4. CHART DATA based on selected time range
      const rangeDate = new Date();
      if (timeRange === '7d') rangeDate.setDate(rangeDate.getDate() - 7);
      else if (timeRange === '30d') rangeDate.setDate(rangeDate.getDate() - 30);
      else if (timeRange === '365d') rangeDate.setFullYear(rangeDate.getFullYear() - 1);

      const { data: chartProfiles } = await supabase
        .from('profiles')
        .select('updated_at, role')
        .gte('updated_at', rangeDate.toISOString())
        .order('updated_at', { ascending: true });

      const dailyData = processChartData(chartProfiles || [], timeRange);
      setChartData(dailyData);

    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  }

  // Helper to group profiles by day/month
  function processChartData(profiles, range) {
    const dataPoints = {};

    if (range === '7d') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toLocaleDateString('en-US', { weekday: 'short' });
        dataPoints[dateStr] = { name: dateStr, readers: 0, authors: 0, sortKey: d.getTime() };
      }
      profiles.forEach(p => {
        const date = new Date(p.updated_at);
        const key = date.toLocaleDateString('en-US', { weekday: 'short' });
        if (dataPoints[key]) {
          if (p.role === 'reader') dataPoints[key].readers++;
          if (p.role === 'author') dataPoints[key].authors++;
        }
      });
    } else if (range === '30d') {
      for (let i = 29; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = `${d.getMonth() + 1}/${d.getDate()}`;
        dataPoints[dateStr] = { name: dateStr, readers: 0, authors: 0, sortKey: d.getTime() };
      }
      profiles.forEach(p => {
        const date = new Date(p.updated_at);
        const key = `${date.getMonth() + 1}/${date.getDate()}`;
        if (dataPoints[key]) {
          if (p.role === 'reader') dataPoints[key].readers++;
          if (p.role === 'author') dataPoints[key].authors++;
        }
      });
    } else if (range === '365d') {
      for (let i = 11; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        const dateStr = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        dataPoints[dateStr] = { name: dateStr, readers: 0, authors: 0, sortKey: d.getFullYear() * 100 + d.getMonth() };
      }
      profiles.forEach(p => {
        const date = new Date(p.updated_at);
        const key = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        if (dataPoints[key]) {
          if (p.role === 'reader') dataPoints[key].readers++;
          if (p.role === 'author') dataPoints[key].authors++;
        }
      });
    }

    return Object.values(dataPoints).sort((a, b) => a.sortKey - b.sortKey);
  }

  const formatWeekly = (count) => {
    if (count === 0) return 'No change';
    return `+${count} this week`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-8)', maxWidth: 1200 }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: 32, fontWeight: 400, color: 'var(--text-main)', margin: '0 0 var(--sp-2) 0', letterSpacing: '-0.01em', fontFamily: 'var(--font-serif)' }}>
          Good morning, Admin.
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0 }}>
          Here's what's happening on Shelfie today.
        </p>
      </div>

      {/* Top Cards Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--sp-5)' }}>
        <StatCard
          title="Total Users"
          value={loading ? '...' : stats.users}
          icon={<Users size={24} />}
          percent={loading ? '' : formatWeekly(weeklyStats.newUsers)}
          trend="up"
        />
        <StatCard
          title="Total Books"
          value={loading ? '...' : stats.books}
          icon={<BookOpen size={24} />}
          percent={loading ? '' : formatWeekly(weeklyStats.newBooks)}
          trend="up"
        />
        <StatCard
          title="Total Revenue"
          value={loading ? '...' : `$${stats.revenue.toLocaleString()}`}
          icon={<CreditCard size={24} />}
          percent={loading ? '' : `+$${weeklyStats.newRevenue} this week`}
          trend="up"
        />
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--sp-5)' }}>

        {/* Main Line Chart */}
        <div className="card" style={{ minHeight: 400, display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>User Growth</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2)' }}>
              <select 
                value={timeRange} 
                onChange={e => setTimeRange(e.target.value)}
                style={{ padding: '4px 8px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', fontSize: 12, background: 'var(--bg-main)', color: 'var(--text-main)', cursor: 'pointer' }}
              >
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="365d">Last Year</option>
              </select>
              <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>Live Data</span>
            </div>
          </div>

          <div style={{ flex: 1, minHeight: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorReaders" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#b07d2e" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#b07d2e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid var(--border)', boxShadow: 'var(--shadow-md)', background: 'var(--bg-card)', color: 'var(--text-main)' }} />
                <Area type="monotone" dataKey="readers" name="Readers" stroke="#b07d2e" strokeWidth={3} fillOpacity={1} fill="url(#colorReaders)" />
                <Area type="monotone" dataKey="authors" name="Authors" stroke="#b0ada8" strokeWidth={3} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Side Bar Chart */}
        <div className="card" style={{ minHeight: 400, display: 'flex', flexDirection: 'column' }}>
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>User Distribution</h3>
          </div>
          <div style={{ flex: 1, minHeight: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: 10, border: '1px solid var(--border)', boxShadow: 'var(--shadow-md)', background: 'var(--bg-card)', color: 'var(--text-main)' }} />
                <Bar dataKey="readers" name="Readers" fill="#b07d2e" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="authors" name="Authors" fill="#e0ddd9" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}

function StatCard({ title, value, icon, percent, trend = 'neutral' }) {
  const isPositive = trend === 'up' || (typeof percent === 'string' && percent.startsWith('+'));
  const isNegative = trend === 'down' || (typeof percent === 'string' && percent.startsWith('-'));

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', padding: 'var(--sp-6)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{
          fontSize: 14, fontWeight: 600, color: 'var(--text-muted)'
        }}>
          {title}
        </div>
        <div style={{
          width: 40, height: 40, borderRadius: 'var(--radius-full)',
          background: 'var(--bg-main)', border: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--text-main)'
        }}>
          {icon}
        </div>
      </div>

      <div style={{ fontSize: 32, fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1, fontFamily: 'var(--font-serif)', color: 'var(--text-main)' }}>
        {value}
      </div>

      {percent && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2)', marginTop: 'var(--sp-2)' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            padding: '4px 8px', borderRadius: 'var(--radius-full)',
            fontSize: 12, fontWeight: 600,
            background: isPositive ? 'rgba(34, 197, 94, 0.1)' : isNegative ? 'rgba(239, 68, 68, 0.1)' : 'var(--bg-main)',
            color: isPositive ? '#16a34a' : isNegative ? '#dc2626' : 'var(--text-muted)',
          }}>
            {isPositive && <TrendingUp size={12} />}
            {isNegative && <TrendingDown size={12} />}
            {percent.split(' ')[0]}
          </div>
          <span style={{ fontSize: 13, color: 'var(--text-faint)' }}>
            {percent.split(' ').slice(1).join(' ')}
          </span>
        </div>
      )}
    </div>
  );
}