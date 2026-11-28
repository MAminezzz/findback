import { Link } from 'react-router-dom';
import { Calendar, MapPin, Tag } from 'lucide-react';
import type { Item } from '../types/models';

interface ItemCardProps {
  item: Item;
}

export function ItemCard({ item }: ItemCardProps) {
  return (
    <article className="card stack" style={{ gap: '0.75rem' }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span
          className={
            item.type === 'found' ? 'badge badge-device' : 'badge badge-warn'
          }
        >
          {item.type === 'found' ? 'Found' : 'Lost'}
        </span>
        <span
          className={
            item.status === 'returned' ? 'badge badge-muted' : 'badge badge-cloud'
          }
        >
          {item.status === 'returned' ? 'Returned' : 'Active'}
        </span>
      </div>

      {item.thumbnailDataUrl && (
        <img
          src={item.thumbnailDataUrl}
          alt={item.title}
          style={{
            width: '100%',
            height: '160px',
            objectFit: 'cover',
            borderRadius: '8px',
            border: '1px solid var(--border)',
          }}
        />
      )}

      <div className="stack" style={{ gap: '0.3rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.08rem' }}>
          <Link to={`/items/${item.id}`}>{item.title}</Link>
        </h3>
        <p className="muted" style={{ margin: 0 }}>
          {item.description.length > 130
            ? `${item.description.slice(0, 127)}...`
            : item.description}
        </p>
      </div>

      <div className="row muted" style={{ fontSize: '0.84rem', gap: '0.9rem' }}>
        <span className="row" style={{ gap: '0.25rem' }}>
          <Tag size={14} aria-hidden="true" />
          {item.category} &middot; {item.color}
        </span>
        <span className="row" style={{ gap: '0.25rem' }}>
          <MapPin size={14} aria-hidden="true" />
          {item.campusArea}
        </span>
        <span className="row" style={{ gap: '0.25rem' }}>
          <Calendar size={14} aria-hidden="true" />
          {item.date}
        </span>
      </div>

      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="muted" style={{ fontSize: '0.82rem' }}>
          Posted by {item.ownerName}
        </span>
        <Link to={`/items/${item.id}`} className="btn btn-secondary">
          View Details
        </Link>
      </div>
    </article>
  );
}
