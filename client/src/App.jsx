import { createContext, useContext, useEffect, useState } from 'react';
import {
  BrowserRouter,
  Link,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
const tokenKey = 'campusconnect_token';
const userKey = 'campusconnect_user';
const api = axios.create({ baseURL: API_URL });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(tokenKey);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function apiMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error.response?.data?.message || fallback;
}

const Auth = createContext(null);
function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(tokenKey));
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(userKey));
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState(Boolean(localStorage.getItem(tokenKey)));

  useEffect(() => {
    if (!token) return;
    api.get('/auth/me')
      .then(({ data }) => {
        setUser(data.user);
        localStorage.setItem(userKey, JSON.stringify(data.user));
      })
      .catch(() => {
        localStorage.removeItem(tokenKey);
        localStorage.removeItem(userKey);
        setToken(null);
        setUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, []);

  const login = (nextToken, nextUser) => {
    localStorage.setItem(tokenKey, nextToken);
    localStorage.setItem(userKey, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  };
  const logout = () => {
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
    setToken(null);
    setUser(null);
  };

  return (
    <Auth.Provider value={{ user, token, authLoading, login, logout }}>
      {children}
    </Auth.Provider>
  );
}
function useAuth() {
  return useContext(Auth);
}

const categories = ['ELECTRONICS', 'ACCESSORIES', 'BOOKS', 'CLOTHING', 'ID_CARDS', 'KEYS', 'BAGS', 'OTHER'];
const pretty = (value = '') => value.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const dateLabel = (value) => value ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Date not provided';

function Icon({ name }) {
  const shapes = {
    home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    activity: <><path d="M3 12h4l3-8 4 16 3-8h4" /></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0" /><circle cx="12" cy="10" r="2.5" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3M15 3h5a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-5" /></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  };
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[name] || shapes.home}</svg>;
}

function Protected({ children }) {
  const { token, authLoading } = useAuth();
  const location = useLocation();
  if (authLoading) return <Loading label="Checking your session" />;
  return token ? children : <Navigate to="/login" replace state={{ from: location.pathname }} />;
}

function Loading({ label = 'Loading your campus community' }) {
  return <div className="loading"><span className="spinner" />{label}</div>;
}
function Notice({ error, success }) {
  if (!error && !success) return null;
  return <div className={`notice ${error ? 'notice-error' : 'notice-success'}`} role="status">{error || success}</div>;
}
function Empty({ title, text, action }) {
  return <div className="empty"><span className="empty-icon">✳</span><h3>{title}</h3><p>{text}</p>{action}</div>;
}

function AppLayout() {
  const { user, logout } = useAuth();
  const [mobileNav, setMobileNav] = useState(false);
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    api.get('/notifications').then(({ data }) => setUnread(data.unreadCount)).catch(() => {});
  }, []);
  const nav = [
    ['/', 'Overview', 'home'],
    ['/browse', 'Browse items', 'search'],
    ['/report', 'Report an item', 'plus'],
    ['/activity', 'My activity', 'activity'],
    ['/notifications', 'Notifications', 'bell'],
  ];
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <Link className="brand" to="/" onClick={() => setMobileNav(false)}><span className="brand-mark">C</span><span>campus<span className="brand-light">connect</span></span></Link>
        <div className="sidebar-caption">CAMPUS COMMUNITY</div>
        <nav className="nav-list">
          {nav.map(([to, label, icon]) => (
            <NavLink key={to} end={to === '/'} to={to} onClick={() => setMobileNav(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon name={icon} /><span>{label}</span>{to === '/notifications' && unread > 0 && <span className="nav-count">{unread}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><span className="help-star">✳</span><strong>Good things find their way back.</strong><p>Help a fellow student reunite with something important.</p></div>
          <NavLink to="/profile" onClick={() => setMobileNav(false)} className="profile-link">
            <span className="avatar">{user?.name?.charAt(0).toUpperCase() || 'S'}</span><span className="profile-summary"><strong>{user?.name || 'Student'}</strong><small>Student account</small></span><Icon name="user" />
          </NavLink>
          <button className="logout-link" onClick={logout}><Icon name="logout" /> Sign out</button>
        </div>
      </aside>
      {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <div className="workspace">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Open navigation" onClick={() => setMobileNav(true)}><Icon name="menu" /></button>
          <div className="topbar-label">THE CAMPUS LOST &amp; FOUND</div>
          <Link to="/report" className="button button-small"><Icon name="plus" /> Post an item</Link>
        </header>
        <main className="page"><Outlet /></main>
        <footer className="footer"><span>CampusConnect</span><span>Making campus a little more connected.</span></footer>
      </div>
    </div>
  );
}

function AuthFrame({ title, subtitle, children, switchText, switchLabel, switchTo }) {
  return <div className="auth-page">
    <div className="auth-art"><Link className="brand brand-inverse" to="/"><span className="brand-mark">C</span><span>campus<span className="brand-light">connect</span></span></Link>
      <div className="art-content"><span className="eyebrow">A COMMUNITY THAT CARES</span><h1>Lost something?<br /><em>Found something?</em></h1><p>A little help from your campus community goes a long way.</p><div className="art-doodle"><span>✳</span><span>↗</span><span>◌</span></div></div>
      <small className="art-foot">A better way to find your way back.</small>
    </div>
    <div className="auth-form-side"><section className="auth-card"><div className="auth-mobile-brand"><Link className="brand" to="/"><span className="brand-mark">C</span><span>campus<span className="brand-light">connect</span></span></Link></div><span className="eyebrow">WELCOME TO YOUR CAMPUS</span><h2>{title}</h2><p className="auth-subtitle">{subtitle}</p>{children}<div className="auth-switch">{switchText} <Link to={switchTo}>{switchLabel}</Link></div></section></div>
  </div>;
}

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) || !form.password) {
      setError('Enter a valid email address and password.');
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post('/auth/login', { email: form.email.trim(), password: form.password });
      login(data.token, data.user);
      navigate(location.state?.from || '/', { replace: true });
    } catch (requestError) {
      setError(apiMessage(requestError, 'Unable to sign in.'));
    } finally {
      setBusy(false);
    }
  };
  return <AuthFrame title="Welcome back" subtitle="Sign in to reconnect lost things with their people." switchText="New to CampusConnect?" switchLabel="Create an account" switchTo="/register">
    <Notice error={error} /><form className="form-stack" onSubmit={submit}>
      <label>Email address<input type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@university.edu" /></label>
      <label>Password<input type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Your password" /></label>
      <button className="button button-wide" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <Icon name="arrow" /></button>
    </form>
  </AuthFrame>;
}

function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.name.trim().length < 2) return setError('Your name must be at least 2 characters.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError('Enter a valid email address.');
    if (form.password.length < 8 || new TextEncoder().encode(form.password).length > 72) return setError('Password must be at least 8 characters and no more than 72 bytes.');
    if (form.phone.trim().length > 20) return setError('Phone number must not exceed 20 characters.');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/register', { ...form, name: form.name.trim(), email: form.email.trim() });
      login(data.token, data.user);
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(apiMessage(requestError, 'Unable to create your account.'));
    } finally {
      setBusy(false);
    }
  };
  return <AuthFrame title="Join your community" subtitle="Create an account to post items and help reunite them with their owners." switchText="Already have an account?" switchLabel="Sign in" switchTo="/login">
    <Notice error={error} /><form className="form-stack" onSubmit={submit}>
      <label>Full name<input autoComplete="name" required minLength="2" maxLength="80" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" /></label>
      <label>Email address<input type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@university.edu" /></label>
      <label>Phone <span className="optional">OPTIONAL</span><input type="tel" autoComplete="tel" maxLength="20" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Add a contact number" /></label>
      <label>Password<input type="password" autoComplete="new-password" minLength="8" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" /></label>
      <button className="button button-wide" disabled={busy}>{busy ? 'Creating account…' : 'Create account'} <Icon name="arrow" /></button>
    </form>
  </AuthFrame>;
}

function useRequest(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const [retryKey, setRetryKey] = useState(0);
  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: '' }));
    loader().then((data) => active && setState({ data, loading: false, error: '' }))
      .catch((error) => active && setState({ data: null, loading: false, error: apiMessage(error) }));
    return () => { active = false; };
  }, [...deps, retryKey]);
  return { ...state, retry: () => setRetryKey((value) => value + 1), setData: (data) => setState((current) => ({ ...current, data })) };
}

function PageHeading({ eyebrow, title, text, action }) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{text && <p>{text}</p>}</div>{action}</div>;
}

function ItemCard({ item }) {
  return <Link to={`/items/${item.id}`} className="item-card">
    <div className={`item-image ${item.type === 'LOST' ? 'image-lost' : 'image-found'}`}>
      {item.imageUrl ? <img src={item.imageUrl} alt="" loading="lazy" /> : <span className="image-placeholder">{item.type === 'LOST' ? '↗' : '✳'}</span>}
      <span className={`tag ${item.type === 'LOST' ? 'tag-lost' : 'tag-found'}`}>{pretty(item.type)}</span>
    </div>
    <div className="item-info"><div className="item-category">{pretty(item.category)}</div><h3>{item.title}</h3><p className="item-description">{item.description}</p>
      <div className="item-meta"><span><Icon name="pin" />{item.location}</span><span><Icon name="calendar" />{dateLabel(item.eventDate)}</span></div>
    </div>
    <div className="item-owner">Posted by <strong>{item.owner?.name || 'Campus student'}</strong></div>
  </Link>;
}

function ItemGrid({ items }) {
  if (!items?.length) return <Empty title="Nothing here just yet" text="Try changing your filters, or be the first to post an item." action={<Link className="text-link" to="/report">Report an item <Icon name="arrow" /></Link>} />;
  return <div className="item-grid">{items.map((item) => <ItemCard item={item} key={item.id} />)}</div>;
}

function DashboardPage() {
  const { user } = useAuth();
  const request = useRequest(async () => {
    const [itemsResponse, mineResponse, myClaimsResponse, receivedResponse] = await Promise.all([
      api.get('/items'), api.get('/items', { params: { mine: 'true' } }), api.get('/claims/my'), api.get('/claims/received'),
    ]);
    return { items: itemsResponse.data.items, mine: mineResponse.data.items, claims: myClaimsResponse.data.claims, received: receivedResponse.data.claims };
  });
  if (request.loading) return <Loading />;
  if (request.error) return <div><PageHeading eyebrow="YOUR CAMPUS, CONNECTED" title={`Hello, ${user?.name?.split(' ')[0] || 'there'}.`} text="Good to see you. Let's help something find its way home." /><Notice error={request.error} /><button className="button secondary" onClick={request.retry}>Try again</button></div>;
  const data = request.data;
  const stats = [
    ['Lost items', data.items.filter((item) => item.type === 'LOST').length, 'currently looking for their owners', 'search'],
    ['Found items', data.items.filter((item) => item.type === 'FOUND').length, 'waiting to be reunited', 'check'],
    ['My posts', data.mine.length, 'open listings you’ve shared', 'plus'],
    ['Pending claims', data.received.filter((claim) => claim.status === 'PENDING').length, 'need your review', 'activity'],
  ];
  return <>
    <PageHeading eyebrow="YOUR CAMPUS, CONNECTED" title={`Hello, ${user?.name?.split(' ')[0] || 'there'}.`} text="Good to see you. Let's help something find its way home." action={<Link className="button" to="/report"><Icon name="plus" /> Report an item</Link>} />
    <div className="stats-grid">{stats.map(([label, value, detail, icon]) => <div className="stat-card" key={label}><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon name={icon} /></span></div><strong className="stat-number">{value}</strong><small>{detail}</small></div>)}</div>
    <section className="section-block"><div className="section-heading"><div><span className="eyebrow">FRESH FROM CAMPUS</span><h2>Recently posted</h2></div><Link className="text-link" to="/browse">Browse all <Icon name="arrow" /></Link></div><ItemGrid items={data.items.slice(0, 3)} /></section>
    <section className="callout"><div><span className="eyebrow">HAVE YOU SEEN IT?</span><h2>Every little detail helps.</h2><p>A location, a date, or a quick description could be just what someone needs.</p></div><Link className="button button-light" to="/report"><Icon name="plus" /> Share a listing</Link></section>
  </>;
}

function BrowsePage() {
  const [filters, setFilters] = useState({ search: '', type: '', category: '' });
  const [applied, setApplied] = useState(filters);
  const [refresh, setRefresh] = useState(0);
  const request = useRequest(async () => {
    const params = Object.fromEntries(Object.entries(applied).filter(([, value]) => value));
    const { data } = await api.get('/items', { params });
    return data.items;
  }, [applied, refresh]);
  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }));
  const searchSubmit = (event) => { event.preventDefault(); setApplied(filters); };
  return <>
    <PageHeading eyebrow="THE COMMUNITY BOARD" title="Find what you’re looking for." text="Search campus listings or browse what your community has shared." />
    <form className="filter-panel" onSubmit={searchSubmit}><label className="search-input"><Icon name="search" /><input value={filters.search} onChange={(e) => update('search', e.target.value)} placeholder="Search an item, detail, or place…" /></label>
      <select aria-label="Item type" value={filters.type} onChange={(e) => { update('type', e.target.value); setApplied((current) => ({ ...current, type: e.target.value })); }}><option value="">All listings</option><option value="LOST">Lost items</option><option value="FOUND">Found items</option></select>
      <select aria-label="Category" value={filters.category} onChange={(e) => { update('category', e.target.value); setApplied((current) => ({ ...current, category: e.target.value })); }}><option value="">All categories</option>{categories.map((category) => <option key={category} value={category}>{pretty(category)}</option>)}</select>
      <button className="button" type="submit">Search</button>
    </form>
    <div className="results-label">{request.data ? `${request.data.length} ${request.data.length === 1 ? 'listing' : 'listings'}` : 'Campus listings'}</div>
    {request.loading ? <Loading label="Finding listings" /> : request.error ? <div className="error-block"><Notice error={request.error} /><button className="button secondary" onClick={request.retry}>Try again</button></div> : <ItemGrid items={request.data} />}
  </>;
}

function ReportPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ type: 'LOST', title: '', description: '', category: '', location: '', eventDate: '', imageUrl: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.title.trim().length < 3 || form.title.trim().length > 120) return setError('Title must be between 3 and 120 characters.');
    if (form.description.trim().length < 10 || form.description.trim().length > 3000) return setError('Description must be between 10 and 3000 characters.');
    if (!form.category) return setError('Choose a category for this item.');
    if (form.location.trim().length < 2 || form.location.trim().length > 150) return setError('Location must be between 2 and 150 characters.');
    if (!form.eventDate || Number.isNaN(new Date(form.eventDate).getTime())) return setError('Choose a valid date.');
    if (form.imageUrl && !/^https?:\/\/.+/i.test(form.imageUrl)) return setError('Image URL must use HTTP or HTTPS.');
    setBusy(true);
    try {
      const { data } = await api.post('/items', { ...form, title: form.title.trim(), description: form.description.trim(), location: form.location.trim(), imageUrl: form.imageUrl || null, eventDate: new Date(form.eventDate).toISOString() });
      navigate(`/items/${data.item.id}`, { state: { success: data.message } });
    } catch (requestError) {
      setError(apiMessage(requestError, 'Unable to report this item.'));
    } finally {
      setBusy(false);
    }
  };
  return <>
    <PageHeading eyebrow="SHARE WITH YOUR COMMUNITY" title="Tell us about it." text="The more you can share, the easier it is to make a connection." />
    <div className="form-card report-card"><Notice error={error} /><form className="form-stack" onSubmit={submit}>
      <fieldset className="type-picker"><legend>What are you reporting?</legend><label className={form.type === 'LOST' ? 'type-selected' : ''}><input type="radio" name="type" value="LOST" checked={form.type === 'LOST'} onChange={() => change('type', 'LOST')} /><span className="type-symbol">↗</span><span><strong>I lost something</strong><small>Help me find it</small></span></label><label className={form.type === 'FOUND' ? 'type-selected' : ''}><input type="radio" name="type" value="FOUND" checked={form.type === 'FOUND'} onChange={() => change('type', 'FOUND')} /><span className="type-symbol">✳</span><span><strong>I found something</strong><small>Help me find the owner</small></span></label></fieldset>
      <div className="form-row"><label>Item name<input required minLength="3" maxLength="120" value={form.title} onChange={(e) => change('title', e.target.value)} placeholder="e.g. Blue water bottle" /></label><label>Category<select required value={form.category} onChange={(e) => change('category', e.target.value)}><option value="">Choose a category</option>{categories.map((category) => <option key={category} value={category}>{pretty(category)}</option>)}</select></label></div>
      <label>Description<textarea required minLength="10" maxLength="3000" rows="4" value={form.description} onChange={(e) => change('description', e.target.value)} placeholder="Color, brand, distinguishing details — anything that might help…" /><small className="field-hint">{form.description.length}/3000 characters</small></label>
      <div className="form-row"><label>Where was it {form.type === 'LOST' ? 'last seen' : 'found'}?<input required minLength="2" maxLength="150" value={form.location} onChange={(e) => change('location', e.target.value)} placeholder="Building, room, or campus area" /></label><label>Date<input type="date" required value={form.eventDate} onChange={(e) => change('eventDate', e.target.value)} /></label></div>
      <label>Image URL <span className="optional">OPTIONAL</span><input type="url" value={form.imageUrl} onChange={(e) => change('imageUrl', e.target.value)} placeholder="https://…" /></label>
      <div className="form-actions"><p>Your contact information is never shown on public listings.</p><button className="button" disabled={busy}>{busy ? 'Sharing…' : 'Share listing'} <Icon name="arrow" /></button></div>
    </form></div>
  </>;
}

function ItemDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const request = useRequest(async () => {
    const { data } = await api.get(`/items/${id}`);
    return data.item;
  }, [id]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(location.state?.success || '');
  const [busy, setBusy] = useState(false);
  if (request.loading) return <Loading label="Loading item details" />;
  if (request.error) return <><PageHeading eyebrow="CAMPUS LISTING" title="We couldn’t find that item." /><Notice error={request.error} /><Link to="/browse" className="text-link">Back to listings <Icon name="arrow" /></Link></>;
  const item = request.data;
  const own = item.owner?.id === user?.id;
  const canClaim = item.type === 'FOUND' && item.status === 'OPEN' && !own;
  const submitClaim = async (event) => {
    event.preventDefault();
    setError('');
    if (message.trim().length < 10 || message.trim().length > 1000) return setError('Your message must be between 10 and 1000 characters.');
    setBusy(true);
    try {
      const { data } = await api.post('/claims', { itemId: item.id, message: message.trim() });
      setSuccess(data.message);
      setMessage('');
    } catch (requestError) {
      setError(apiMessage(requestError, 'Unable to submit your claim.'));
    } finally {
      setBusy(false);
    }
  };
  return <>
    <Link to="/browse" className="back-link">← Back to all listings</Link>
    <div className="detail-layout"><article className="detail-main">
      <div className={`detail-image ${item.imageUrl ? '' : 'detail-image-empty'}`}>{item.imageUrl ? <img src={item.imageUrl} alt={item.title} /> : <span>{item.type === 'LOST' ? '↗' : '✳'}</span>}<span className={`tag ${item.type === 'LOST' ? 'tag-lost' : 'tag-found'}`}>{pretty(item.type)}</span></div>
      <div className="detail-content"><div className="item-category">{pretty(item.category)} <span className="status-dot">·</span> {pretty(item.status)}</div><h1>{item.title}</h1><p className="detail-description">{item.description}</p><div className="detail-facts"><div><Icon name="pin" /><span><small>LOCATION</small><strong>{item.location}</strong></span></div><div><Icon name="calendar" /><span><small>{item.type === 'LOST' ? 'LAST SEEN' : 'FOUND ON'}</small><strong>{dateLabel(item.eventDate)}</strong></span></div></div></div>
    </article><aside className="detail-aside"><span className="eyebrow">POSTED BY</span><div className="owner-card"><span className="avatar avatar-large">{item.owner?.name?.charAt(0).toUpperCase() || 'S'}</span><div><strong>{item.owner?.name || 'Campus student'}</strong><small>Campus community member</small></div></div>
      <div className="claim-box">{own ? <><h3>This is your listing</h3><p>You can manage your reports from My activity.</p><Link className="button secondary button-wide" to="/activity">View my activity</Link></> : canClaim ? <><h3>Is this yours?</h3><p>Share a few details to help the owner confirm it belongs to you.</p><form className="form-stack" onSubmit={submitClaim}><label>Your claim<textarea rows="4" minLength="10" maxLength="1000" required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe a detail only the owner would know…" /></label><small className="field-hint">{message.length}/1000 characters</small><Notice error={error} success={success} /><button className="button button-wide" disabled={busy}>{busy ? 'Submitting…' : 'Submit a claim'} <Icon name="arrow" /></button></form></> : <><h3>{pretty(item.status) || 'Not available'}</h3><p>This listing is no longer accepting claims.</p><Notice success={success} /></>}</div>
    </aside></div>
  </>;
}

function ActivityPage() {
  const itemsReq = useRequest(async () => (await api.get('/items', { params: { mine: 'true' } })).data.items);
  const myClaimsReq = useRequest(async () => (await api.get('/claims/my')).data.claims);
  const receivedReq = useRequest(async () => (await api.get('/claims/received')).data.claims);
  const [updating, setUpdating] = useState('');
  const [error, setError] = useState('');
  const busy = itemsReq.loading || myClaimsReq.loading || receivedReq.loading;
  const failed = itemsReq.error || myClaimsReq.error || receivedReq.error;
  const process = async (id, status) => {
    setError('');
    setUpdating(id);
    try {
      await api.patch(`/claims/${id}`, { status });
      await Promise.all([myClaimsReq.retry(), receivedReq.retry()]);
    } catch (requestError) {
      setError(apiMessage(requestError, 'Unable to update the claim.'));
    } finally {
      setUpdating('');
    }
  };
  if (busy) return <Loading label="Loading your activity" />;
  if (failed) return <><PageHeading eyebrow="YOUR CORNER OF CAMPUS" title="My activity" text="Keep track of the listings and claims you’re part of." /><Notice error={failed} /><button className="button secondary" onClick={() => { itemsReq.retry(); myClaimsReq.retry(); receivedReq.retry(); }}>Try again</button></>;
  return <>
    <PageHeading eyebrow="YOUR CORNER OF CAMPUS" title="My activity" text="Keep track of the listings and claims you’re part of." action={<Link className="button" to="/report"><Icon name="plus" /> New listing</Link>} />
    <Notice error={error} />
    <ActivitySection title="My reported items" count={itemsReq.data.length}>{itemsReq.data.length ? <div className="activity-list">{itemsReq.data.map((item) => <div className="activity-row" key={item.id}><div className={`activity-type ${item.type === 'LOST' ? 'activity-type-lost' : ''}`}>{item.type === 'LOST' ? '↗' : '✳'}</div><div className="activity-copy"><Link to={`/items/${item.id}`}>{item.title}</Link><small>{pretty(item.type)} · {pretty(item.category)} · {dateLabel(item.eventDate)}</small></div><span className={`pill ${item.status === 'OPEN' ? 'pill-open' : 'pill-muted'}`}>{pretty(item.status)}</span></div>)}</div> : <Empty title="No reports yet" text="Post a lost or found item to see it here." action={<Link className="text-link" to="/report">Create a report <Icon name="arrow" /></Link>} />}</ActivitySection>
    <ActivitySection title="Claims received" count={receivedReq.data.length}>{receivedReq.data.length ? <div className="activity-list">{receivedReq.data.map((claim) => <div className="claim-row" key={claim.id}><div className="claim-row-top"><div className="activity-copy"><strong>{claim.item?.title || 'Your item'}</strong><small>From {claim.claimant?.name || 'a student'} · {dateLabel(claim.createdAt)}</small></div><span className={`pill pill-${claim.status.toLowerCase()}`}>{pretty(claim.status)}</span></div><p className="claim-message">{claim.message}</p>{claim.status === 'PENDING' && <div className="claim-actions"><button className="button button-small" disabled={updating === claim.id} onClick={() => process(claim.id, 'APPROVED')}>{updating === claim.id ? 'Saving…' : 'Approve claim'}</button><button className="button button-small secondary" disabled={updating === claim.id} onClick={() => process(claim.id, 'REJECTED')}>Decline</button></div>}</div>)}</div> : <Empty title="No claims to review" text="When a student claims one of your found items, it will show up here." />}</ActivitySection>
    <ActivitySection title="Claims I submitted" count={myClaimsReq.data.length}>{myClaimsReq.data.length ? <div className="activity-list">{myClaimsReq.data.map((claim) => <div className="activity-row" key={claim.id}><div className="activity-type">✳</div><div className="activity-copy"><Link to={`/items/${claim.item?.id}`}>{claim.item?.title || 'Found item'}</Link><small>Your claim · {dateLabel(claim.createdAt)}</small></div><span className={`pill pill-${claim.status.toLowerCase()}`}>{pretty(claim.status)}</span></div>)}</div> : <Empty title="No claims submitted" text="See something you recognize? Share a claim with the item owner." action={<Link className="text-link" to="/browse">Browse found items <Icon name="arrow" /></Link>} />}</ActivitySection>
  </>;
}
function ActivitySection({ title, count, children }) {
  return <section className="activity-section"><div className="section-heading"><h2>{title}</h2><span className="count-badge">{count}</span></div>{children}</section>;
}

function NotificationsPage() {
  const request = useRequest(async () => (await api.get('/notifications')).data);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const markOne = async (id) => {
    setError('');
    try {
      await api.patch(`/notifications/${id}/read`);
      request.setData({ ...request.data, unreadCount: Math.max(0, request.data.unreadCount - 1), notifications: request.data.notifications.map((n) => n.id === id ? { ...n, isRead: true } : n) });
    } catch (requestError) { setError(apiMessage(requestError, 'Unable to update notification.')); }
  };
  const markAll = async () => {
    setError('');
    setBusy(true);
    try {
      await api.patch('/notifications/read-all');
      request.setData({ ...request.data, unreadCount: 0, notifications: request.data.notifications.map((n) => ({ ...n, isRead: true })) });
    } catch (requestError) { setError(apiMessage(requestError, 'Unable to update notifications.')); }
    finally { setBusy(false); }
  };
  if (request.loading) return <Loading label="Loading notifications" />;
  return <>
    <PageHeading eyebrow="A LITTLE UPDATE" title="Notifications" text="Stay in the loop when something happens with your listings." action={request.data.unreadCount > 0 && <button className="button secondary" disabled={busy} onClick={markAll}>{busy ? 'Updating…' : 'Mark all as read'}</button>} />
    <Notice error={request.error || error} />
    {request.error ? <button className="button secondary" onClick={request.retry}>Try again</button> : request.data.notifications.length ? <div className="notification-list">{request.data.notifications.map((notification) => <div className={`notification-row ${notification.isRead ? '' : 'notification-unread'}`} key={notification.id}><span className="notification-mark"><Icon name="bell" /></span><div className="notification-copy"><p>{notification.message}</p><small>{dateLabel(notification.createdAt)}</small></div>{!notification.isRead && <button className="mark-read" onClick={() => markOne(notification.id)}>Mark read</button>}{notification.itemId && <Link className="notification-open" to={`/items/${notification.itemId}`} aria-label="Open related item"><Icon name="arrow" /></Link>}</div>)}</div> : <Empty title="All quiet on campus" text="You don’t have any notifications yet." />}
  </>;
}

function ProfilePage() {
  const { user, logout } = useAuth();
  return <>
    <PageHeading eyebrow="YOUR ACCOUNT" title="Profile" text="Your CampusConnect student account." />
    <section className="profile-card"><span className="avatar avatar-profile">{user?.name?.charAt(0).toUpperCase() || 'S'}</span><div className="profile-details"><span className="eyebrow">STUDENT PROFILE</span><h2>{user?.name}</h2><dl><div><dt>Email address</dt><dd>{user?.email}</dd></div><div><dt>Phone</dt><dd>{user?.phone || 'Not provided'}</dd></div><div><dt>Account type</dt><dd>{pretty(user?.role || 'STUDENT')}</dd></div><div><dt>Member since</dt><dd>{dateLabel(user?.createdAt)}</dd></div></dl><button className="button secondary" onClick={logout}><Icon name="logout" /> Sign out</button></div></section>
  </>;
}

function App() {
  return <AuthProvider><BrowserRouter><Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route element={<Protected><AppLayout /></Protected>}>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/browse" element={<BrowsePage />} />
      <Route path="/report" element={<ReportPage />} />
      <Route path="/items/:id" element={<ItemDetailPage />} />
      <Route path="/activity" element={<ActivityPage />} />
      <Route path="/notifications" element={<NotificationsPage />} />
      <Route path="/profile" element={<ProfilePage />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></BrowserRouter></AuthProvider>;
}

export default App;
