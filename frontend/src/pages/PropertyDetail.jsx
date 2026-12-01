import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  MapPin,
  Pencil,
  Ruler,
  Star,
  Trash2,
  UploadCloud,
  User
} from 'lucide-react';
import { propertiesApi } from '../api/properties';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useQuery, useSubmit } from '../hooks/useQuery';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge
} from '../components/ui';
import { PROPERTY_TYPE_LABELS } from '../utils/constants';
import { formatArea, formatCurrency, formatDate, titleCase } from '../utils/format';

const STATUSES = ['AVAILABLE', 'RESERVED', 'SOLD', 'RENTED', 'INACTIVE'];

export default function PropertyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin, isSuperAdmin } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);
  const { busy, submit } = useSubmit();

  const { data, loading, error, reload } = useQuery(() => propertiesApi.get(id), [id]);
  const [deleteImage, setDeleteImage] = useState(null);
  const [deleteProperty, setDeleteProperty] = useState(false);
  const [activeImage, setActiveImage] = useState(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (data?.images?.length) {
      const primary = data.images.find((image) => image.isPrimary) || data.images[0];
      setActiveImage(primary.imageUrl);
    }
  }, [data]);

  const upload = async (files) => {
    if (!files?.length) return;
    const form = new FormData();
    Array.from(files).forEach((file) => form.append('files', file));
    try {
      setUploading(true);
      await propertiesApi.uploadImages(id, Array.from(files));
      toast.success('Images uploaded', `${files.length} image(s) added to this listing.`);
      reload();
    } catch (err) {
      toast.error('Upload failed', err?.response?.data?.message || 'Check the file type and size (max 5MB each).');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const [uploading, setUploading] = useState(false);

  const makePrimary = async (image) => {
    try {
      await propertiesApi.setPrimaryImage(id, image.id);
      toast.success('Primary image set', 'The cover photo has been updated.');
      reload();
    } catch (err) {
      toast.error('Could not update image', err?.response?.data?.message);
    }
  };

  const removeImage = async () => {
    if (!deleteImage) return;
    const result = await submit(() => propertiesApi.deleteImage(id, deleteImage.id), {
      onSuccess: () => {
        toast.success('Image removed', 'The photo was deleted from this listing.');
        setDeleteImage(null);
        reload();
      }
    });
    if (!result) toast.error('Could not delete image');
  };

  const changeStatus = async (status) => {
    try {
      await propertiesApi.updateStatus(id, status);
      toast.success('Status updated', `Property is now ${status.toLowerCase()}.`);
      reload();
    } catch (err) {
      toast.error('Could not update status', err?.response?.data?.message);
    }
  };

  const removeProperty = async () => {
    const result = await submit(() => propertiesApi.remove(id), {
      onSuccess: () => {
        toast.success('Property deleted', 'The listing was removed.');
        navigate('/properties', { replace: true });
      }
    });
    if (!result) toast.error('Could not delete property');
  };

  if (loading && !data) {
    return (
      <div className="card">
        <LoadingState label="Loading property…" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="card">
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  const property = data;
  const images = property.images || [];

  return (
    <>
      <PageHeader
        title={property.title}
        subtitle={`${property.propertyCode} · ${PROPERTY_TYPE_LABELS[property.propertyType] || property.propertyType} · ${property.city}`}
        breadcrumb={[<Link to="/properties" key="props" style={{ color: 'inherit' }}>Properties</Link>, property.propertyCode]}
        actions={
          <>
            <Link to="/properties" className="btn btn-secondary">
              <ArrowLeft size={16} /> Back
            </Link>
            {isAdmin ? (
              <Link to={`/properties?edit=${property.id}`} className="btn btn-primary">
                <Pencil size={16} /> Edit listing
              </Link>
            ) : null}
          </>
        }
      />

      <div className="detail-grid">
        <div className="flex-col gap-4">
          <div className="card">
            <div className="property-thumb" style={{ height: 320, borderRadius: '16px 16px 0 0' }}>
              {activeImage || property.primaryImageUrl ? (
                <img src={activeImage || property.primaryImageUrl} alt={property.title} style={{ objectFit: 'cover' }} />
              ) : (
                <span className="placeholder">
                  <Building2 size={42} />
                </span>
              )}
              <span className="property-status">
                <StatusBadge value={property.status} />
              </span>
            </div>

            {images.length > 1 ? (
              <div className="card-body">
                <div className="gallery">
                  {images.map((image) => (
                    <div
                      className="gallery-item"
                      key={image.id}
                      style={{ cursor: 'pointer', outline: activeImage === image.imageUrl ? '2px solid var(--primary)' : 'none' }}
                      onClick={() => setActiveImage(image.imageUrl)}
                    >
                      <img src={image.imageUrl} alt="Property" loading="lazy" />
                      {image.isPrimary ? <span className="primary-tag">Cover</span> : null}
                      {isAdmin ? (
                        <div className="gallery-actions" onClick={(event) => event.stopPropagation()}>
                          {!image.isPrimary ? (
                            <button type="button" onClick={() => makePrimary(image)} title="Set as cover" aria-label="Set as cover">
                              <Star size={12} />
                            </button>
                          ) : null}
                          <button type="button" onClick={() => setDeleteImage(image)} title="Delete image" aria-label="Delete image">
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {isAdmin ? (
            <div className="card">
              <div className="card-head">
                <div className="section-title">
                  <ImagePlus size={16} /> Manage photos
                </div>
                <span className="tiny muted">JPG, PNG or WEBP · max 5MB each</span>
              </div>
              <div className="card-body">
                <div
                  className={`dropzone ${dragging ? 'drag' : ''}`}
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDragging(false);
                    upload(event.dataTransfer.files);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') fileRef.current?.click();
                  }}
                >
                  {uploading ? (
                    <span className="flex items-center gap-2" style={{ justifyContent: 'center' }}>
                      <span className="spinner sm" /> Uploading images…
                    </span>
                  ) : (
                    <>
                      <UploadCloud size={22} style={{ margin: '0 auto 6px' }} />
                      Click to choose images or drag &amp; drop them here
                    </>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(event) => upload(event.target.files)}
                />
                <p className="tiny muted mt-2">
                  The first uploaded image becomes the cover photo if the listing has no images yet.
                </p>
              </div>
            </div>
          ) : null}

          <div className="card">
            <div className="card-head">
              <div className="section-title">Overview</div>
            </div>
            <div className="card-body">
              <p style={{ fontSize: '0.88rem', color: 'var(--text-soft)', whiteSpace: 'pre-line' }}>
                {property.description || 'No description provided for this listing yet.'}
              </p>

              <div className="divider" />

              <div className="kv">
                <div className="kv-item">
                  <span>Price</span>
                  <strong>{formatCurrency(property.price)}</strong>
                </div>
                {property.negotiablePrice ? (
                  <div className="kv-item">
                    <span>Negotiable at</span>
                    <strong>{formatCurrency(property.negotiablePrice)}</strong>
                  </div>
                ) : null}
                <div className="kv-item">
                  <span>Listing</span>
                  <strong>{property.listingType === 'RENT' ? 'For rent' : 'For sale'}</strong>
                </div>
                <div className="kv-item">
                  <span>Built-up area</span>
                  <strong>{formatArea(property.builtUpArea)}</strong>
                </div>
                <div className="kv-item">
                  <span>Land area</span>
                  <strong>{formatArea(property.landArea)}</strong>
                </div>
                <div className="kv-item">
                  <span>Furnishing</span>
                  <strong>{titleCase(property.furnishingStatus)}</strong>
                </div>
                <div className="kv-item">
                  <span>Facing</span>
                  <strong>{property.facingDirection || '—'}</strong>
                </div>
                <div className="kv-item">
                  <span>Age</span>
                  <strong>{property.propertyAge ? `${property.propertyAge} yrs` : 'New'}</strong>
                </div>
              </div>

              <div className="divider" />

              <div className="flex items-start gap-2">
                <MapPin size={16} style={{ marginTop: 2, color: 'var(--muted)' }} />
                <div>
                  <strong style={{ fontSize: '0.85rem' }}>{property.address}</strong>
                  <div className="tiny muted">
                    {property.city}, {property.state} — {property.pincode}
                  </div>
                  {property.googleMapsLocation ? (
                    <a
                      className="link-btn mt-1"
                      href={property.googleMapsLocation}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open in Google Maps <ExternalLink size={12} />
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside className="flex-col gap-4">
          <div className="card">
            <div className="card-head">
              <div className="section-title">Quick facts</div>
            </div>
            <div className="card-body">
              <div className="detail-list">
                <div className="detail-row">
                  <span>Status</span>
                  <span>
                    <StatusBadge value={property.status} />
                  </span>
                </div>
                <div className="detail-row">
                  <span>Bedrooms</span>
                  <span>
                    <BedDouble size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> {property.bedrooms || 0}
                  </span>
                </div>
                <div className="detail-row">
                  <span>Bathrooms</span>
                  <span>
                    <Bath size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> {property.bathrooms || 0}
                  </span>
                </div>
                <div className="detail-row">
                  <span>Area</span>
                  <span>
                    <Ruler size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> {formatArea(property.builtUpArea)}
                  </span>
                </div>
                <div className="detail-row">
                  <span>Listed</span>
                  <span>
                    <CalendarDays size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> {formatDate(property.createdAt)}
                  </span>
                </div>
                <div className="detail-row">
                  <span>Listed by</span>
                  <span>
                    <User size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> {property.createdByName || 'System'}
                  </span>
                </div>
              </div>

              {isAdmin ? (
                <div className="mt-4">
                  <label className="tiny strong" htmlFor="status-select">
                    Change availability
                  </label>
                  <select
                    id="status-select"
                    className="select mt-1"
                    value={property.status}
                    onChange={(event) => changeStatus(event.target.value)}
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {titleCase(status)}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {isSuperAdmin ? (
                <button
                  type="button"
                  className="btn btn-danger-soft btn-block mt-4"
                  onClick={() => setDeleteProperty(true)}
                >
                  <Trash2 size={15} /> Delete listing
                </button>
              ) : null}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="section-title">Actions</div>
            </div>
            <div className="card-body flex-col gap-2">
              <Link to={`/leads?propertyId=${property.id}`} className="quick-action">
                <CheckCircle2 size={16} /> Find matching leads
              </Link>
              <Link to="/site-visits" className="quick-action">
                <CalendarDays size={16} /> Schedule a site visit
              </Link>
              <Link to="/deals" className="quick-action">
                <Building2 size={16} /> Start a deal
              </Link>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(deleteImage)}
        title="Delete this image?"
        message="The photo will be removed from the listing permanently."
        confirmLabel="Delete image"
        busy={busy}
        onCancel={() => setDeleteImage(null)}
        onConfirm={removeImage}
      />

      <ConfirmDialog
        open={deleteProperty}
        title="Delete this property?"
        message={`"${property.title}" will be permanently removed along with its images.`}
        confirmLabel="Delete property"
        busy={busy}
        onCancel={() => setDeleteProperty(false)}
        onConfirm={removeProperty}
      />
    </>
  );
}
