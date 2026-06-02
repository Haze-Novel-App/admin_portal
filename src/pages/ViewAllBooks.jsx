import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { Book, User, Loader, Coins } from 'lucide-react';
import styles from '../assets/styles/ViewAllBooks.module.css';

export default function ViewAllBooks() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchBooks();
  }, []);

  async function fetchBooks() {
    try {
      const { data, error } = await supabase
        .from('books')
        .select('*')
        .order('submitted_at', { ascending: false });

      if (error) throw error;
      setBooks(data || []);
    } catch (error) {
      console.error('Error fetching books:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.pageHeader}>
        <h2 className={styles.pageTitle}>
          View All Books <span className={styles.bookCount}>({books.length})</span>
        </h2>
      </div>

      {loading ? (
        <div className={styles.loadingState}>
          <Loader className="animate-spin" size={32} /> &nbsp;Loading books...
        </div>
      ) : books.length === 0 ? (
        <div className={styles.emptyState}>
          <Book size={64} style={{ opacity: 0.3 }} />
          <h3>No books found</h3>
          <p>Books will appear here once authors submit them.</p>
        </div>
      ) : (
        <div className={styles.booksGrid}>
          {books.map((book) => (
            <div 
              key={book.id} 
              className={styles.bookCard}
              onClick={() => navigate(`/dashboard/all-books/${book.id}`)}
              style={{ cursor: 'pointer' }}
            >
              <div className={styles.coverContainer}>
                {book.cover_url ? (
                  <img
                    src={book.cover_url}
                    alt={book.title}
                    className={styles.coverImage}
                  />
                ) : (
                  <div className={styles.coverPlaceholder}>
                    <Book size={48} />
                  </div>
                )}
              </div>
              <div className={styles.bookCardInfo}>
                <div className={styles.bookCardTitle}>{book.title}</div>
                <div className={styles.bookCardAuthor}>
                  <User size={14} /> {book.author_name || 'Unknown Author'}
                </div>
                <div className={styles.bookCredits}>
                  <Coins size={14} /> Credits Allocated: {book.credits_allocated || 0}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
