'use client';

import React from 'react';
import { AppProvider, useApp } from '../context/AppContext';
import SvgSprite from '../components/common/SvgSprite';
import Header from '../components/common/Header';
import Breadcrumb from '../components/common/Breadcrumb';
import Toast from '../components/common/Toast';
import PbiDrawer from '../components/common/PbiDrawer';

// Views
import LandingView from '../components/views/LandingView';
import ExploreView from '../components/views/ExploreView';
import MitraView from '../components/views/MitraView';
import SavedView from '../components/views/SavedView';
import CompanyDashboardView from '../components/views/CompanyDashboardView';
import WorkspaceView from '../components/views/WorkspaceView';
import AdminView from '../components/views/AdminView';
import LoginView from '../components/views/LoginView';
import AdminLoginView from '../components/views/AdminLoginView';

// Modals
import AddMemberModal from '../components/modals/AddMemberModal';
import RoleModal from '../components/modals/RoleModal';
import ProgramDetailModal from '../components/modals/ProgramDetailModal';
import CreateProgramModal from '../components/modals/CreateProgramModal';
import PartnerDetailModal from '../components/modals/PartnerDetailModal';
import InterestModal from '../components/modals/InterestModal';

function MainContent() {
  const { currentView } = useApp();

  return (
    <>
      <SvgSprite />
      <Header />
      <Breadcrumb />

      {currentView === 'landing' && <LandingView />}
      {currentView === 'explore' && <ExploreView />}
      {currentView === 'mitra' && <MitraView />}
      {currentView === 'saved' && <SavedView />}
      {currentView === 'dash-company' && <CompanyDashboardView />}
      {currentView === 'workspace' && <WorkspaceView />}
      {currentView === 'dash-admin' && <AdminView />}
      {currentView === 'login' && <LoginView />}
      {currentView === 'login-admin' && <AdminLoginView />}

      {/* Modals & Overlays */}
      <AddMemberModal />
      <RoleModal />
      <ProgramDetailModal />
      <CreateProgramModal />
      <PartnerDetailModal />
      <InterestModal />

      {/* PBI Floating Guide Drawer & Toasts */}
      <PbiDrawer />
      <Toast />
    </>
  );
}

export default function Home() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}
