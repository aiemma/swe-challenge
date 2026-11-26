import { useEffect, useState } from 'react';

import { ProductCard } from '../components/ProductCard';
import { useAuth } from '../hooks/useAuth';
import { ApiError } from '../services/api';
import { listProducts } from '../services/product.service';

import type { ProductPage } from '../types/product';

const PAGE_SIZE = 10;

export function ProductsPage() {
  const { accessToken, signOut } = useAuth();

  const [cursors, setCursors] =
    useState<(string | null)[]>([null]);

  const [pageIndex, setPageIndex] = useState(0);

  const [page, setPage] =
    useState<ProductPage | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const cursor = cursors[pageIndex];

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    const controller = new AbortController();

    async function loadProducts(token: string) {
      try {
        const result = await listProducts(
          token,
          PAGE_SIZE,
          cursor,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setPage(result);
          setError('');
        }
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setPage(null);

        if (error instanceof ApiError) {
          switch (error.status) {
            case 401:
              signOut();
              break;

            case 403:
              setError(
                'You do not have permission to view products.',
              );
              break;

            case 429:
              setError(
                'Request limit reached. Please try again later.',
              );
              break;

            case 400:
              setError(
                'Unable to load this page. Return to the first page.',
              );
              break;

            default:
              setError('Unable to load products.');
          }
        } else {
          setError(
            'Unable to connect to the server.',
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadProducts(accessToken);

    return () => controller.abort();
  }, [
    accessToken,
    cursor,
    retryCount,
    signOut,
  ]);

  function prepareRequest() {
    setLoading(true);
    setError('');
    setPage(null);
  }

  function handleNext() {
    if (loading || !page?.nextCursor) {
      return;
    }

    const nextCursor = page.nextCursor;

    prepareRequest();

    setCursors((previous) => [
      ...previous.slice(0, pageIndex + 1),
      nextCursor,
    ]);

    setPageIndex(pageIndex + 1);
  }

  function handlePrevious() {
    if (loading || pageIndex === 0) {
      return;
    }

    prepareRequest();
    setPageIndex(pageIndex - 1);
  }

  function handleRetry() {
    prepareRequest();
    setRetryCount((previous) => previous + 1);
  }

  function handleReset() {
    prepareRequest();
    setCursors([null]);
    setPageIndex(0);
    setRetryCount((previous) => previous + 1);
  }

  return (
    <>
      <header className="app-header">
        <div className="header-content">
          <span className="brand">
            Product Catalog
          </span>

          <button
            className="button-secondary"
            onClick={signOut}
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="products-layout">
        <h1>Products</h1>

        <p className="muted">
          Browse your available products.
        </p>

        <section
          className="product-results"
          aria-label="Product results"
          aria-busy={loading}
        >
          {loading && (
            <p className="status-message" role="status">
              Loading products...
            </p>
          )}

          {!loading && error && (
            <div className="error-panel">
              <p role="alert">{error}</p>

              <div className="error-actions">
                <button
                  className="button-secondary"
                  onClick={handleRetry}
                >
                  Try again
                </button>

                {pageIndex > 0 && (
                  <button
                    className="button-secondary"
                    onClick={handleReset}
                  >
                    First page
                  </button>
                )}
              </div>
            </div>
          )}

          {!loading && !error && page && (
            <>
              {page.items.length === 0 ? (
                <p className="status-message">
                  No products available on this page.
                </p>
              ) : (
                <div className="product-grid">
                  {page.items.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        <nav
          className="pagination"
          aria-label="Product pagination"
        >
          <button
            className="button-secondary"
            onClick={handlePrevious}
            disabled={loading || pageIndex === 0}
          >
            Previous
          </button>

          <span aria-live="polite">
            Page {pageIndex + 1}
          </span>

          <button
            onClick={handleNext}
            disabled={loading || !page?.nextCursor}
          >
            Next
          </button>
        </nav>
      </main>
    </>
  );
}