import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bath,
  BedDouble,
  Building2,
  LayoutGrid,
  MapPin,
  Pencil,
  Plus,
  Rows3,
  Ruler,
  Trash2
} from 'lucide-react';
import { propertiesApi } from '../api/properties';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounced, useQuery, useSubmit } from '../hooks/useQuery';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  SearchBox,
  StatusBadge
} from '../components/ui';
import { PROPERTY_TYPE_LABELS } from '../utils/constants';
import { formatArea, formatCurrency, formatDate, priceShort } from '../utils/format';

const STATUSES = ['AVAILABLE', 'RESERVED', 'SOLD', 'RENTED', 'INACTIVE'];
const TYPES = Object.keys(PROPERTY_TYPE_LABELS);

const EMPTY_FORM = {
  title: '',
  propertyType: 'APARTMENT',
  listingType: 'SALE',
  description: '',
  price: '',
  negotiablePrice: '',
  bedrooms: 2,
  bathrooms: 2,
  builtUpArea: '',
  landArea: '',
  facingDirection: 'East',
  propertyAge: 0,
  furnishingStatus: 'SEMI_FURNISHED',
  address: '',
  city: '',
  state: 'Tamil Nadu',
  pincode: '',
  googleMapsLocation: '',
  status: 'AVAILABLE'
};

const FURNISHING = ['UNFURNISHED', 'SEMI_FURNISHED', 'FURNISHED'];

export default function Properties() {
  const { isAdmin, isSuperAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [view, setView] = useState('grid');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ status: '', type: '', listingType: '', city: '' });
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(12);
  const [cities, setCities] = useState([]);

  const debouncedSearch = useDebounced(search);

  const query = useMemo(
    () => ({ q: debouncedSearch, ...filters, page, size, sortBy: 'createdAt', direction: 'desc' }),
    [debouncedSearch, filters, page, size]
  );

  const { data, loading, error, reload } = useQuery(() => propertiesApi.list(query), [query]);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { busy, error: formError, fieldErrors, submit } = useSubmit();

  useEffect(() => {
    propertiesApi.cities().then(setCities).catch(() => setCities([]));
  }, []);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch, filters, size]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (property) => {
    setEditing(property);
    setForm({
      title: property.title || '',
      propertyType: property.propertyType || 'APARTMENT',
      listingType: property.listingType || 'SALE',
      description: property.description || '',
      price: property.price ?? '',
      negotiablePrice: property.negotiablePrice ?? '',
      bedrooms: property.bedrooms ?? 0,
      bathrooms: property.bathrooms ?? 0,
      builtUpArea: property.builtUpArea ?? '',
      landArea: property.landArea ?? '',
      facingDirection: property.facingDirection || '',
      propertyAge: property.propertyAge ?? 0,
      furnishingStatus: property.furnishingStatus || 'SEMI_FURNISHED',
      address: property.address || '',
      city: property.city || '',
      state: property.state || '',
      pincode: property.pincode || '',
      googleMapsLocation: property.googleMapsLocation || '',
      status: property.status || 'AVAILABLE'
    });
    setFormOpen(true);
  };

  const updateField = (key) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  useEffect(() => {
    const editId = searchParams.get('edit');
    if (!editId) return;
    propertiesApi
      .get(editId)
      .then((property) => {
        openEdit(property);
        setSearchParams({}, { replace: true });
      })
      .catch(() => setSearchParams({}, { replace: true }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const payloadFrom = (state) => ({
    ...state,
    price: Number(state.price),
    negotiablePrice: state.negotiablePrice === '' ? null : Number(state.negotiablePrice),
    bedrooms: state.bedrooms === '' ? 0 : Number(state.bedrooms),
    bathrooms: state.bathrooms === '' ? 0 : Number(state.bathrooms),
    builtUpArea: state.builtUpArea === '' ? null : Number(state.builtUpArea),
    landArea: state.landArea === '' ? null : Number(state.landArea),
    propertyAge: state.propertyAge === '' ? 0 : Number(state.propertyAge)
  });

  const saveProperty = async (event) => {
    event.preventDefault();
    const payload = payloadFrom(form);
    const result = await submit(
      () => (editing ? propertiesApi.update(editing.id, payload) : propertiesApi.create(payload)),
      {
        onSuccess: () => {
          toast.success(editing ? 'Property updated' : 'Property created', `${form.title} saved successfully.`);
          setFormOpen(false);
          reload();
        }
      }
    );
    if (result && !editing) navigate(`/properties/${result.id}`);
  };

  const changeStatus = async (property, status) => {
    try {
      await propertiesApi.updateStatus(property.id, status);
      toast.success('Status updated', `${property.title} is now ${status.toLowerCase()}.`);
      reload();
    } catch (err) {
      toast.error('Could not update status', err?.response?.data?.message);
    }
  };

  const removeProperty = async () => {
    if (!deleteTarget) return;
    const result = await submit(() => propertiesApi.remove(deleteTarget.id), {
      onSuccess: () => {
        toast.success('Property deleted', `${deleteTarget.title} was removed.`);
        setDeleteTarget(null);
        reload();
      }
    });
    if (!result) toast.error('Could not delete property');
  };

  const content = data?.content || [];

  return (
    <>
      <PageHeader
        title="Properties"
        subtitle="Manage listings, pricing, images and availability."
        breadcrumb={['Pipeline', 'Properties']}
        actions={
          isAdmin ? (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Add property
            </button>
          ) : null
        }
      />

      <div className="card">
        <div className="toolbar">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Search title, code, city…"
            className="search"
          />
          <select
            className="select"
            value={filters.status}
            onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0) + status.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={filters.type}
            onChange={(event) => setFilters((prev) => ({ ...prev, type: event.target.value }))}
            aria-label="Filter by type"
          >
            <option value="">All types</option>
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {PROPERTY_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={filters.listingType}
            onChange={(event) => setFilters((prev) => ({ ...prev, listingType: event.target.value }))}
            aria-label="Filter by listing type"
          >
            <option value="">Sale &amp; rent</option>
            <option value="SALE">For sale</option>
            <option value="RENT">For rent</option>
          </select>
          <select
            className="select"
            value={filters.city}
            onChange={(event) => setFilters((prev) => ({ ...prev, city: event.target.value }))}
            aria-label="Filter by city"
          >
            <option value="">All cities</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          <div className="toolbar-spacer" />
          <div className="view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={view === 'grid' ? 'active' : ''}
              onClick={() => setView('grid')}
              aria-label="Grid view"
            >
              <LayoutGrid size={15} />
            </button>
            <button
              type="button"
              className={view === 'table' ? 'active' : ''}
              onClick={() => setView('table')}
              aria-label="Table view"
            >
              <Rows3 size={15} />
            </button>
          </div>
        </div>

        {loading && !data ? (
          <LoadingState label="Loading properties…" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !content.length ? (
          <EmptyState
            icon={Building2}
            title="No properties found"
            message="Try adjusting your filters, or add your first listing."
            action={
              isAdmin ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                  <Plus size={14} /> Add property
                </button>
              ) : null
            }
          />
        ) : view === 'grid' ? (
          <div className="card-body">
            <div className="property-grid">
              {content.map((property) => (
                <article className="property-card" key={property.id}>
                  <Link to={`/properties/${property.id}`} className="property-thumb">
                    {property.primaryImageUrl ? (
                      <img src={property.primaryImageUrl} alt={property.title} loading="lazy" />
                    ) : (
                      <span className="placeholder">
                        <Building2 size={30} />
                      </span>
                    )}
                    <span className="property-status">
                      <StatusBadge value={property.status} />
                    </span>
                  </Link>
                  <div className="property-body">
                    <div className="flex justify-between gap-2 items-center">
                      <span className="property-price">{priceShort(property.price)}</span>
                      <span className="badge plain badge-gray">
                        {property.listingType === 'RENT' ? 'For rent' : 'For sale'}
                      </span>
                    </div>
                    <Link to={`/properties/${property.id}`} className="property-title">
                      {property.title}
                    </Link>
                    <div className="property-meta">
                      <span>
                        <MapPin size={13} /> {property.city}
                      </span>
                      {property.bedrooms ? (
                        <span>
                          <BedDouble size={13} /> {property.bedrooms} BHK
                        </span>
                      ) : null}
                      {property.bathrooms ? (
                        <span>
                          <Bath size={13} /> {property.bathrooms}
                        </span>
                      ) : null}
                      {property.builtUpArea ? (
                        <span>
                          <Ruler size={13} /> {formatArea(property.builtUpArea)}
                        </span>
                      ) : null}
                    </div>
                    <div className="property-foot">
                      <span className="tiny muted">{property.propertyCode}</span>
                      {isAdmin ? (
                        <div className="flex gap-1">
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => openEdit(property)}
                            aria-label="Edit property"
                          >
                            <Pencil size={14} />
                          </button>
                          {isSuperAdmin ? (
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon btn-sm"
                              onClick={() => setDeleteTarget(property)}
                              aria-label="Delete property"
                            >
                              <Trash2 size={14} />
                            </button>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Type</th>
                  <th>City</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Listed</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {content.map((property) => (
                  <tr key={property.id}>
                    <td>
                      <Link to={`/properties/${property.id}`} className="cell-main">
                        {property.title}
                      </Link>
                      <span className="cell-sub">{property.propertyCode}</span>
                    </td>
                    <td>{PROPERTY_TYPE_LABELS[property.propertyType] || property.propertyType}</td>
                    <td>{property.city}</td>
                    <td className="nowrap">{formatCurrency(property.price)}</td>
                    <td>
                      {isAdmin ? (
                        <select
                          className="select"
                          style={{ height: 30, minWidth: 118, fontSize: '0.74rem' }}
                          value={property.status}
                          onChange={(event) => changeStatus(property, event.target.value)}
                          aria-label="Property status"
                        >
                          {STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <StatusBadge value={property.status} />
                      )}
                    </td>
                    <td className="nowrap tiny muted">{formatDate(property.createdAt)}</td>
                    <td>
                      <div className="cell-actions">
                        {isAdmin ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => openEdit(property)}
                            aria-label="Edit property"
                          >
                            <Pencil size={14} />
                          </button>
                        ) : null}
                        {isSuperAdmin ? (
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            onClick={() => setDeleteTarget(property)}
                            aria-label="Delete property"
                          >
                            <Trash2 size={14} />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={data?.page ?? 0}
          totalPages={data?.totalPages ?? 0}
          totalElements={data?.totalElements ?? 0}
          size={data?.size ?? size}
          onPageChange={setPage}
        />
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit property' : 'Add property'}
        subtitle={editing ? `Updating ${editing.propertyCode}` : 'Create a new listing for your portfolio.'}
        size="wide"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)} disabled={busy}>
              Cancel
            </button>
            <button type="submit" form="property-form" className="btn btn-primary" disabled={busy}>
              {busy ? <span className="spinner sm light" /> : null}
              {editing ? 'Save changes' : 'Create property'}
            </button>
          </>
        }
      >
        {formError ? <div className="alert alert-error mb-4">{formError}</div> : null}
        <form id="property-form" onSubmit={saveProperty}>
          <div className="form-grid">
            <Field label="Title" required error={fieldErrors.title} full>
              <input className="input" value={form.title} onChange={updateField('title')} placeholder="e.g. Lakeview 3BHK Apartment" required />
            </Field>
            <Field label="Property type" required>
              <select className="select" value={form.propertyType} onChange={updateField('propertyType')}>
                {TYPES.map((type) => (
                  <option key={type} value={type}>
                    {PROPERTY_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Listing type" required>
              <select className="select" value={form.listingType} onChange={updateField('listingType')}>
                <option value="SALE">For sale</option>
                <option value="RENT">For rent</option>
              </select>
            </Field>
            <Field label="Price (₹)" required error={fieldErrors.price}>
              <input className="input" type="number" min="1" value={form.price} onChange={updateField('price')} required />
            </Field>
            <Field label="Negotiable price (₹)">
              <input className="input" type="number" min="0" value={form.negotiablePrice} onChange={updateField('negotiablePrice')} />
            </Field>
            <Field label="Bedrooms">
              <input className="input" type="number" min="0" value={form.bedrooms} onChange={updateField('bedrooms')} />
            </Field>
            <Field label="Bathrooms">
              <input className="input" type="number" min="0" value={form.bathrooms} onChange={updateField('bathrooms')} />
            </Field>
            <Field label="Built-up area (sq.ft)">
              <input className="input" type="number" min="0" value={form.builtUpArea} onChange={updateField('builtUpArea')} />
            </Field>
            <Field label="Land area (sq.ft)">
              <input className="input" type="number" min="0" value={form.landArea} onChange={updateField('landArea')} />
            </Field>
            <Field label="Furnishing">
              <select className="select" value={form.furnishingStatus} onChange={updateField('furnishingStatus')}>
                {FURNISHING.map((item) => (
                  <option key={item} value={item}>
                    {item.replace(/_/g, ' ').toLowerCase()}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Facing direction">
              <input className="input" value={form.facingDirection} onChange={updateField('facingDirection')} />
            </Field>
            <Field label="Property age (years)">
              <input className="input" type="number" min="0" value={form.propertyAge} onChange={updateField('propertyAge')} />
            </Field>
            <Field label="Status">
              <select className="select" value={form.status} onChange={updateField('status')}>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Address" required error={fieldErrors.address} full>
              <textarea className="textarea" value={form.address} onChange={updateField('address')} rows={2} required />
            </Field>
            <Field label="City" required error={fieldErrors.city}>
              <input className="input" value={form.city} onChange={updateField('city')} required />
            </Field>
            <Field label="State" required error={fieldErrors.state}>
              <input className="input" value={form.state} onChange={updateField('state')} required />
            </Field>
            <Field label="Pincode" required error={fieldErrors.pincode}>
              <input className="input" value={form.pincode} onChange={updateField('pincode')} inputMode="numeric" maxLength={6} required />
            </Field>
            <Field label="Google Maps link">
              <input className="input" value={form.googleMapsLocation} onChange={updateField('googleMapsLocation')} placeholder="https://maps.google.com/…" />
            </Field>
            <Field label="Description" full>
              <textarea className="textarea" value={form.description} onChange={updateField('description')} rows={3} />
            </Field>
          </div>
        </form>
        {!editing ? (
          <p className="tiny muted mt-3">You can upload photos from the property page after it is created.</p>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete property?"
        message={`This will permanently remove "${deleteTarget?.title}" and its images. Linked deals and visits may prevent deletion.`}
        confirmLabel="Delete property"
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={removeProperty}
      />
    </>
  );
}
