import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { ArrowLeft, BookOpen, Users, User, FileText, Check, AlertCircle, Bot, Eye } from 'lucide-react';
import styles from '../assets/styles/ReviewDashboard.module.css'; // Reusing some of the dashboard styles

export default function BookDetails() {
  const { bookId } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [reviewHistoryMap, setReviewHistoryMap] = useState({});
  const [chapterViewers, setChapterViewers] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (bookId) {
      fetchBookData();
    }
  }, [bookId]);

  async function fetchBookData() {
    try {
      setLoading(true);
      // 1. Fetch Book Details
      const { data: bookData, error: bookError } = await supabase
        .from('books')
        .select('*')
        .eq('id', bookId)
        .single();

      if (bookError) throw bookError;
      setBook(bookData);

      // 2. Fetch Chapters
      const { data: chaptersData, error: chaptersError } = await supabase
        .from('chapters')
        .select('*')
        .eq('book_id', bookId)
        .order('chapter_number', { ascending: true });

      if (chaptersError) throw chaptersError;
      
      const loadedChapters = chaptersData || [];
      setChapters(loadedChapters);

      if (loadedChapters.length > 0) {
        const chapterIds = loadedChapters.map(c => c.id);

        // 3. Fetch Review History
        const { data: historyData, error: histError } = await supabase
          .from('chapter_review_history')
          .select('*')
          .in('chapter_id', chapterIds)
          .order('review_number', { ascending: true });

        if (!histError) {
          const histMap = {};
          (historyData || []).forEach(row => {
            if (!histMap[row.chapter_id]) histMap[row.chapter_id] = [];
            histMap[row.chapter_id].push(row);
          });
          setReviewHistoryMap(histMap);
        }

        // 4. Fetch Viewers / Reading Progress
        const { data: progressData, error: progressError } = await supabase
          .from('reading_progress')
          .select('last_read_chapter')
          .eq('book_id', bookId);

        if (!progressError) {
          const viewersMap = {};
          loadedChapters.forEach(c => {
            // Count how many readers have progressed to or past this chapter
            const viewers = (progressData || []).filter(p => p.last_read_chapter >= c.chapter_number).length;
            viewersMap[c.id] = viewers;
          });
          setChapterViewers(viewersMap);
        }
      }
    } catch (error) {
      console.error('Error fetching book details:', error);
      alert('Error fetching book details');
    } finally {
      setLoading(false);
    }
  }

  const handleBack = () => {
    navigate(-1);
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingState}>
          Loading book details...
        </div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyState}>
          Book not found.
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.pageHeader}>
        <button className={styles.backBtn} onClick={handleBack}>
          <ArrowLeft size={18} /> Back
        </button>
      </div>

      <div className={styles.detailPanel}>
        <div className={styles.detailHeader}>
          <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
            {book.cover_url ? (
              <img src={book.cover_url} alt={book.title} style={{ width: 120, height: 160, objectFit: 'cover', borderRadius: 8 }} />
            ) : (
              <div style={{ width: 120, height: 160, background: '#e2e8f0', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <BookOpen size={32} color="#a0aec0" />
              </div>
            )}
            <div>
              <h2 style={{ margin: 0, fontSize: 24, color: '#1A202C' }}>{book.title}</h2>
              <div style={{ marginTop: 8, display: 'flex', gap: 16, fontSize: 14, color: '#718096' }}>
                <span><User size={16} style={{ display: 'inline', marginRight: 4 }} /> {book.author_name}</span>
                <span><FileText size={16} style={{ display: 'inline', marginRight: 4 }} /> {chapters.length} Chapters</span>
              </div>
              <p style={{ marginTop: 16, fontSize: 14, color: '#4A5568', lineHeight: 1.6, maxWidth: 800 }}>
                {book.synopsis || "No description available."}
              </p>
            </div>
          </div>
        </div>

        <div className={styles.chapterGrid}>
          {chapters.length === 0 ? (
            <div className={styles.emptyState}>
              <BookOpen size={48} style={{ opacity: 0.3 }} />
              <h3>No Chapters Yet</h3>
              <p>This book currently has no chapters uploaded.</p>
            </div>
          ) : (
            chapters.map((chapter) => {
              const status = chapter.status || 'draft';
              const chapterHistory = reviewHistoryMap[chapter.id] || [];
              const latestReview = chapterHistory[chapterHistory.length - 1];
              const viewers = chapterViewers[chapter.id] || 0;

              return (
                <div key={chapter.id} className={`${styles.chapterCard} ${styles[status]}`} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                    <div className={styles.chapterInfo}>
                      <h4 style={{ margin: 0 }}>Chapter {chapter.chapter_number}: {chapter.title}</h4>
                      <div className={styles.chapterMeta}>
                        <span className={`${styles.statusPill} ${styles[status]}`}>
                          {status.toUpperCase()}
                        </span>
                        <span><Eye size={14} style={{ display: 'inline', marginRight: 4 }} /> {viewers} Viewers</span>
                        <span><FileText size={14} style={{ display: 'inline', marginRight: 4 }} /> {chapter.word_count || 0} words</span>
                      </div>
                    </div>
                  </div>

                  {latestReview ? (
                    <div style={{ background: '#f7fafc', padding: 16, borderRadius: 8, width: '100%', fontSize: 13, border: '1px solid #edf2f7' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 8, color: '#2d3748' }}>
                        <Bot size={16} color="#6b46c1" /> Latest AI Review Summary
                      </div>
                      <p style={{ margin: 0, color: '#4a5568', lineHeight: 1.5 }}>
                        {latestReview.summary || "No summary provided in the report."}
                      </p>
                      {latestReview.decision && (
                        <div style={{ marginTop: 8, fontWeight: 600, color: latestReview.decision === 'approved' ? '#38A169' : '#E53E3E' }}>
                          Decision: {latestReview.decision.toUpperCase()}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ background: '#f7fafc', padding: 12, borderRadius: 8, width: '100%', fontSize: 13, color: '#a0aec0', fontStyle: 'italic' }}>
                      No reviews available for this chapter yet.
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
