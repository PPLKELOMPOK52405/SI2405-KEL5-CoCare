'use client';

import React, { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import {
  AppProvider,
  useApp,
  PATH_TO_VIEW,
  VIEW_ACCESS_RULES,
  checkViewPermission,
} from '../../context/AppContext';
import SvgSprite from './SvgSprite';
import Header from './Header';
import Breadcrumb from './Breadcrumb';
import Toast from './Toast';
import PbiDrawer from './PbiDrawer';

// Modals
import AddMemberModal from '../modals/AddMemberModal';
import TaskModal from '../modals/TaskModal';
import BudgetModal from '../modals/BudgetModal';
import RoleModal from '../modals/RoleModal';
import ProgramDetailModal from '../modals/ProgramDetailModal';
import CreateProgramModal from '../modals/CreateProgramModal';
import PartnerDetailModal from '../modals/PartnerDetailModal';
import InterestModal from '../modals/InterestModal';
import CreateMatchingCriteriaModal from '../modals/CreateMatchingCriteriaModal';
import WorkspaceModal from '../modals/WorkspaceModal';

function RouteSecurityGuard({ children }) {
  const pathname = usePathname();
  const { currentUser, isAuthChecked, switchView } = useApp();

  const viewName = PATH_TO_VIEW[pathname] || 'landing';
  const requiredRoles = VIEW_ACCESS_RULES[viewName];

  // Public route -> render immediately
  if (!requiredRoles) {
    return children;
  }

  // Protected route -> wait for localStorage session check
  if (!isAuthChecked) {
    return (
      <main
        className="view-section active"
        style={{
          minHeight: 'calc(100vh - 140px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem 1.25rem',
        }}
      >
        <div
          className="card"
          style={{
            maxWidth: '440px',
            width: '100%',
            padding: '2rem',
            textAlign: 'center',
            borderRadius: 'var(--radius-xl)',
          }}
        >
          <i
            className="fa-solid fa-shield-halved text-green"
            style={{ fontSize: '2rem', marginBottom: '0.75rem' }}
          ></i>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '0.35rem' }}>
            Memverifikasi Sesi Keamanan...
          </h3>
          <p className="text-xs text-muted">Memeriksa otorisasi akun pengguna Co-Care.</p>
        </div>
      </main>
    );
  }

  const permission = checkViewPermission(viewName, currentUser);

  // Unauthorized -> block protected view completely and show lock notice while redirecting
  if (!permission.allowed) {
    const isAdminTarget = viewName === 'dash-admin';
    return (
      <main
        className="view-section active"
        style={{
          minHeight: 'calc(100vh - 140px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem 1.25rem',
        }}
      >
        <div
          className="card"
          style={{
            maxWidth: '480px',
            width: '100%',
            padding: '2.25rem 2rem',
            textAlign: 'center',
            borderRadius: 'var(--radius-xl)',
            border: isAdminTarget ? '1px solid #FECACA' : '1px solid var(--border-color)',
            boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.1)',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              background: isAdminTarget ? '#FEE2E2' : 'var(--color-pale-green)',
              color: isAdminTarget ? '#DC2626' : 'var(--color-deep-green)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.35rem',
              marginBottom: '1rem',
            }}
          >
            <i className="fa-solid fa-lock"></i>
          </div>
          <h2
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: '1.35rem',
              fontWeight: 700,
              color: 'var(--color-charcoal)',
              marginBottom: '0.5rem',
            }}
          >
            Halaman Terkunci
          </h2>
          <p
            style={{
              fontSize: '0.86rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.5,
              marginBottom: '1.4rem',
            }}
          >
            {permission.message}
          </p>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => switchView('landing')}
            >
              <i className="fa-solid fa-house"></i> Beranda Publik
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => switchView(permission.redirectView)}
              style={
                isAdminTarget
                  ? { background: '#DC2626', borderColor: '#DC2626', color: '#FFFFFF' }
                  : undefined
              }
            >
              <i className="fa-solid fa-arrow-right-to-bracket"></i>{' '}
              {isAdminTarget ? 'Login Super Admin' : 'Masuk ke Akun'}
            </button>
          </div>
        </div>
      </main>
    );
  }

  return children;
}

export default function AppShell({ children }) {
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.setAttribute('data-hydrated', 'true');
    }
  }, []);

  return (
    <AppProvider>
      <SvgSprite />
      <Header />
      <Breadcrumb />

      <RouteSecurityGuard>{children}</RouteSecurityGuard>

      {/* Modals & Overlays */}
      <AddMemberModal />
      <TaskModal />
      <BudgetModal />
      <RoleModal />
      <ProgramDetailModal />
      <CreateProgramModal />
      <PartnerDetailModal />
      <InterestModal />
      <CreateMatchingCriteriaModal />
      <WorkspaceModal />

      {/* PBI Floating Guide Drawer & Toasts */}
      <PbiDrawer />
      <Toast />
    </AppProvider>
  );
}
