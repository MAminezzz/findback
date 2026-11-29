import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Backpack,
  BookOpen,
  Calendar,
  CheckCircle2,
  KeyRound,
  Laptop,
  MapPin,
  Package,
  Shirt,
  Tag,
  Watch,
} from 'lucide-react';
import type { Item, ItemCategory } from '../types/models';

interface ItemCardProps {
  item: Item;
  isDemoPreview?: boolean;
}

function CategoryIcon({ category }: { category: ItemCategory }) {
  switch (category) {
    case 'electronics':
      return <Laptop size={28} aria-hidden="true" />;
    case 'keys':
      return <KeyRound size={28} aria-hidden="true" />;
    case 'bags':
      return <Backpack size={28} aria-hidden="true" />;
    case 'clothing':
      return <Shirt size={28} aria-hidden="true" />;
    case 'books':
      return <BookOpen size={28} aria-hidden="true" />;
    case 'accessories':
      return <Watch size={28} aria-hidden="true" />;
    default:
      return <Package size={28} aria-hidden="true" />;
  }
}

export function ItemCard({ item, isDemoPreview = false }: ItemCardProps) {
  const isFound = item.type === 'found';
  return (
    <article
      className={`card card-interactive stack ${isFound ? 'card-found' : 'card-lost'}`}
      style={{ gap: '0.8rem' }}
    >
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className={isFound ? 'badge badge-found' : 'badge badge-lost'}>
          {isFound ? (
            <CheckCircle2 size={13} aria-hidden="true" />
          ) : (
            <AlertCircle size={13} aria-hidden="true" />
          )}
          {isFound ? 'FOUND ITEM' : 'LOST ITEM'}
        </span>
        <div className="row" style={{ gap: '6px' }}>
          {isDemoPreview && (
            <span className="badge badge-warn">Demo Preview</span>
          )}
          <span
            className={
              item.status === 'returned' ? 'badge badge-muted' : 'badge badge-cloud'
            }
          >
            {item.status === 'returned' ? 'Returned' : 'Active'}
          </span>
        </div>
      </div>

      {item.thumbnailDataUrl ? (
        <img
          src={item.thumbnailDataUrl}
          alt={item.title}
          style={{
            width: '100%',
            height: '165px',
            objectFit: 'cover',
            borderRadius: '12px',
            border: '1px solid var(--border)',
          }}
        />
      ) : (
        <div
          style={{
            width: '100%',
            height: '110px',
            borderRadius: '12px',
            border: '1px dashed var(--border)',
            background: 'var(--surface-muted)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--primary)',
            gap: '10px',
          }}
        >
          <CategoryIcon category={item.category} />
          <span className="muted" style={{ fontWeight: 600 }}>
            {item.category} &middot; {item.color}
          </span>
        </div>
      )}

      <div className="stack" style={{ gap: '0.35rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.1rem' }}>
          {isDemoPreview ? (
            item.title
          ) : (
            <Link to={`/items/${item.id}`}>{item.title}</Link>
          )}
        </h3>
        <p className="muted" style={{ margin: 0 }}>
          {item.description.length > 130
            ? `${item.description.slice(0, 127)}...`
            : item.description}
        </p>
      </div>

      <div className="row muted" style={{ fontSize: '0.84rem', gap: '0.85rem' }}>
        <span className="row" style={{ gap: '4px' }}>
          <Tag size={14} aria-hidden="true" />
          {item.category} &middot; {item.color}
        </span>
        <span className="row" style={{ gap: '4px' }}>
          <MapPin size={14} aria-hidden="true" />
          {item.campusArea}
        </span>
        <span className="row" style={{ gap: '4px' }}>
          <Calendar size={14} aria-hidden="true" />
          {item.date}
        </span>
      </div>

      <div className="row" style={{ justifyContent: 'space-between', marginTop: 'auto' }}>
        <span className="muted" style={{ fontSize: '0.82rem' }}>
          Posted by {item.ownerName}
        </span>
        {isDemoPreview ? (
          <Link to="/post" className="btn btn-secondary">
            Post Real Item
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        ) : (
          <Link to={`/items/${item.id}`} className="btn btn-secondary">
            View Details
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>
    </article>
  );
}
