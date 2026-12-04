# React Usage Reference - ANVAYA Platform

This document details all locations where React features are used in the ANVAYA Heritage Tourism Platform.

## 📊 Overview

The ANVAYA platform is built with **Next.js 14** (App Router), which uses React 18 for client-side interactivity.

### Technology Stack:
- **Framework:** Next.js 14.2.35 (App Router)
- **React Version:** 18.x
- **UI Library:** React (client components)
- **Rendering:** Server Components (default) + Client Components (interactive)

---

## 🎯 React Context Providers (Global State)

### Location: `/context/`

These provide global state management across the application:

| File | Purpose | React Features Used |
|------|---------|-------------------|
| **AuthContext.jsx** | User authentication state | `createContext`, `useContext`, `useState`, `useEffect` |
| **LanguageContext.jsx** | Multi-language support (10 languages) | `createContext`, `useContext`, `useState`, `useEffect`, `useMemo` |
| **ThemeContext.jsx** | Dark/Light theme toggle | `createContext`, `useContext`, `useState`, `useEffect` |

#### Usage Example:
```jsx
// In any component
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';

function MyComponent() {
  const { user, login, logout } = useAuth();
  const { currentLanguage, changeLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  // ...
}
```

---

## 🔐 Authentication Pages (Client Components)

### Location: `/app/(auth)/`

| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **login/page.jsx** | User login form | `useState`, `useEffect`, `useRouter` |
| **register/page.jsx** | User registration | `useState`, `useEffect`, `useRouter` |
| **forgot-password/page.jsx** | Password reset request | `useState`, `useRouter` |
| **reset-password/page.jsx** | Password reset with token | `useState`, `useEffect`, `useSearchParams` |

#### Key React Features:
- **Form state management** with `useState`
- **Form validation** with state and effects
- **Client-side navigation** with Next.js `useRouter`
- **API calls** with `fetch` in `useEffect`

---

## 🏛️ Public Pages (Visitor-Facing)

### Location: `/app/(public)/`

| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **page.jsx** | Homepage with hero, features | `useState`, `useEffect` |
| **explore/page.jsx** | Heritage site catalog | `useState`, `useEffect`, `useMemo` |
| **crowd-status/page.jsx** | Real-time crowd monitoring | `useState`, `useEffect`, `useCallback` |
| **sites/[slug]/book/page.jsx** | Booking form | `useState`, `useEffect`, `useRef`, `useRouter` |

#### Key React Features:
- **Search and filter** state management
- **Real-time updates** with intervals in `useEffect`
- **Form handling** with controlled inputs
- **Performance optimization** with `useMemo`, `useCallback`

---

## 👤 Visitor Dashboard

### Location: `/app/(visitor)/`

| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **dashboard/page.jsx** | User bookings dashboard | `useState`, `useEffect`, `useAuth` |
| **profile/page.jsx** | User profile management | `useState`, `useEffect`, `useAuth` |

---

## 💼 Admin Portal (Management)

### Location: `/app/admin/`

All admin pages are client components with extensive React usage:

### Admin Dashboard & Core
| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **layout.jsx** | Admin layout wrapper | `useAuth`, `useRouter`, `useEffect` |
| **page.jsx** | Admin overview dashboard | `useState`, `useEffect` |
| **settings/page.jsx** | System settings | `useState`, `useEffect` |

### Heritage Site Management
| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **sites/page.jsx** | Sites list/table | `useState`, `useEffect`, `useMemo` |
| **sites/new/page.jsx** | Create new site | `useState`, `useEffect`, `useRouter` |
| **sites/[id]/page.jsx** | View site details | `useState`, `useEffect`, `useParams` |
| **sites/[id]/edit/page.jsx** | Edit site (complex form) | `useState`, `useEffect`, `useRef`, `useRouter` |

**Key React Features in Site Management:**
- **Image upload** with `useRef` for file inputs
- **Gallery management** with array state
- **Form validation** with state
- **Drag-and-drop** ordering (state arrays)

### Booking Management
| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **bookings/page.jsx** | Bookings list with filters | `useState`, `useEffect`, `useMemo` |
| **bookings/[id]/page.jsx** | Booking details | `useState`, `useEffect`, `useParams` |

### User & Access Management
| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **users/page.jsx** | User management table | `useState`, `useEffect`, `useMemo` |

### Reports & Analytics
| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **reports/page.jsx** | Analytics dashboard | `useState`, `useEffect`, `useMemo` |
| **crowd/page.jsx** | Crowd telemetry | `useState`, `useEffect`, `useCallback` |

### Financial Management
| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **refunds/page.jsx** | Refund processing | `useState`, `useEffect` |

### Notifications
| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **notifications/page.jsx** | Email notification portal | `useState`, `useEffect`, `useMemo` |

### Time Slots
| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **slots/page.jsx** | Time slot management | `useState`, `useEffect` |

---

## 💳 Booking & Payment Flow

### Location: `/app/booking/` & `/app/tickets/`

| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **booking/payment/[id]/page.jsx** | Payment processing | `useState`, `useEffect`, `useParams`, `useRouter` |
| **booking/confirmation/[reference]/page.jsx** | Booking confirmation | `useState`, `useEffect`, `useParams` |
| **tickets/[reference]/page.jsx** | Ticket display | `useState`, `useEffect`, `useParams` |

#### Key React Features:
- **Payment gateway integration** with state management
- **Real-time status updates** with `useEffect` polling
- **QR code generation** (client-side)

---

## 🧩 Reusable Components

### Location: `/components/`

#### UI Components
| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **ui/Modal.jsx** | Modal dialog | `useState`, `useEffect`, `useRef` |
| **ui/Button.jsx** | Button component | None (presentational) |
| **ui/Card.jsx** | Card container | None (presentational) |
| **ui/Skeleton.jsx** | Loading skeleton | None (presentational) |

#### Navigation Components
| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **navigation/LanguageToggle.jsx** | Language switcher | `useLanguage`, `useState` |
| **navigation/MobileMenu.jsx** | Mobile navigation | `useState`, `useEffect` |
| **navigation/MobileNavigation.jsx** | Mobile nav wrapper | `useState` |
| **layout/Header.jsx** | Site header | `useAuth`, `useTheme` |
| **layout/Footer.jsx** | Site footer | None |

#### Admin Components
| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **admin/AdminHeader.jsx** | Admin header | `useAuth`, `useState` |
| **admin/Sidebar.jsx** | Admin sidebar | `usePathname`, `useState` |

#### Site Components
| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **site/SiteImage.jsx** | Image with fallback | `useState`, `useEffect` |
| **site/SiteCard.jsx** | Site preview card | None |

#### Internationalization
| File | Purpose | React Hooks Used |
|------|---------|-----------------|
| **i18n/DomTranslator.jsx** | DOM translation wrapper | `useLanguage`, `useEffect`, `useRef` |

---

## 🎣 Custom Hooks

### Location: `/hooks/`

| File | Purpose | Description |
|------|---------|-------------|
| **useAuth.js** | Authentication state | Wraps AuthContext |
| **useLanguage.js** | Language state | Wraps LanguageContext |
| **useTheme.js** | Theme state | Wraps ThemeContext |
| **useDebounce.js** | Debounced values | Performance optimization for search |
| **useLocalStorage.js** | LocalStorage sync | Persistent client state |

---

## 📋 React Hooks Usage Summary

### Most Common Hooks Used:

1. **useState** (Used in ~40 files)
   - Form inputs
   - Modal visibility
   - Loading states
   - Filter states
   - Pagination

2. **useEffect** (Used in ~38 files)
   - Data fetching
   - Authentication checks
   - Real-time updates
   - Side effects
   - Cleanup subscriptions

3. **useRouter** (Next.js) (Used in ~25 files)
   - Navigation after actions
   - Programmatic routing
   - Query params handling

4. **useRef** (Used in ~8 files)
   - File input references
   - DOM element access
   - Mutable values without re-render

5. **useMemo** (Used in ~12 files)
   - Expensive calculations
   - Filtered/sorted lists
   - Performance optimization

6. **useCallback** (Used in ~6 files)
   - Event handlers optimization
   - Prevent unnecessary re-renders

7. **useContext** (Used via custom hooks)
   - Auth state (useAuth)
   - Language state (useLanguage)
   - Theme state (useTheme)

8. **useParams** (Next.js) (Used in ~10 files)
   - Dynamic route params
   - ID extraction from URL

9. **useSearchParams** (Next.js) (Used in ~5 files)
   - Query string handling
   - URL state management

---

## 🔄 Client vs Server Components

### Server Components (Default - No React Hooks):
- `/app/api/**` - API routes (no React)
- `/app/(public)/about/page.jsx` - Static content
- `/app/(public)/contact/page.jsx` - Static content
- `/app/(public)/privacy/page.jsx` - Static content
- `/app/layout.jsx` - Root layout (server)

### Client Components (With 'use client' directive):
All files listed above that use React hooks have:
```jsx
'use client';
```
at the top of the file.

---

## 🎨 React Patterns Used

### 1. Context Pattern (Global State)
```jsx
// context/AuthContext.jsx
export const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);
```

### 2. Custom Hooks Pattern
```jsx
// hooks/useDebounce.js
export function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  // ...
  return debouncedValue;
}
```

### 3. Controlled Components (Forms)
```jsx
const [formData, setFormData] = useState({ name: '', email: '' });
<input 
  value={formData.name}
  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
/>
```

### 4. Conditional Rendering
```jsx
{loading && <Skeleton />}
{error && <ErrorMessage />}
{data && <DataDisplay data={data} />}
```

### 5. List Rendering with Keys
```jsx
{sites.map((site) => (
  <SiteCard key={site._id} site={site} />
))}
```

### 6. Event Handling
```jsx
const handleSubmit = async (e) => {
  e.preventDefault();
  // Handle form submission
};
```

### 7. Side Effects with Cleanup
```jsx
useEffect(() => {
  const interval = setInterval(fetchData, 5000);
  return () => clearInterval(interval);
}, []);
```

---

## 📦 React Libraries Used

### From package.json:
```json
{
  "react": "^18.3.1",
  "react-dom": "^18.3.1",
  "next": "14.2.35"
}
```

### No Additional React Libraries:
- ❌ No Redux/MobX (uses Context API)
- ❌ No React Query (direct fetch calls)
- ❌ No React Hook Form (manual form handling)
- ❌ No React Router (uses Next.js App Router)
- ❌ No styled-components (uses Tailwind CSS)

---

## 🚀 Performance Optimizations

### 1. Memoization
- `useMemo` for filtered lists
- `useCallback` for event handlers
- `React.memo` for expensive components (where needed)

### 2. Code Splitting
- Next.js automatic code splitting
- Dynamic imports for heavy components
- Lazy loading for images

### 3. Server Components
- Default to server rendering
- Only use client components when needed
- Reduces JavaScript bundle size

---

## 🔍 Finding React Code

### Search Commands:

**Find all client components:**
```bash
grep -r "'use client'" app/ components/
```

**Find useState usage:**
```bash
grep -r "useState" app/ components/ --include="*.jsx"
```

**Find useEffect usage:**
```bash
grep -r "useEffect" app/ components/ --include="*.jsx"
```

**Find Context usage:**
```bash
grep -r "createContext\|useContext" . --include="*.jsx"
```

---

## 📝 Best Practices Followed

✅ **Use Server Components by default**  
✅ **Add 'use client' only when needed**  
✅ **Keep state as local as possible**  
✅ **Use Context for truly global state**  
✅ **Memoize expensive calculations**  
✅ **Clean up side effects**  
✅ **Use semantic HTML**  
✅ **Handle loading and error states**  
✅ **Validate forms client-side**  
✅ **Use controlled components**

---

## 🎓 Learning Resources

If you're new to React or Next.js:

- **React Official Docs:** https://react.dev
- **Next.js App Router:** https://nextjs.org/docs/app
- **React Hooks Reference:** https://react.dev/reference/react
- **Next.js Routing:** https://nextjs.org/docs/app/building-your-application/routing

---

**Last Updated:** December 2026  
**React Version:** 18.3.1  
**Next.js Version:** 14.2.35
