'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  BarChart3,
  Briefcase,
  FolderOpen,
  Menu,
  Plus,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AgencyDatabase,
  AssetFolder,
  BrandAsset,
  Client,
  SavedPost,
  WorkspaceSettings,
} from '@/lib/types';
import { INITIAL_AGENCY_DB } from '@/lib/seed-data';
import {
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from '@/lib/firebase-auth';
import { DashboardView } from '@/components/DashboardView';
import { ClientsView } from '@/components/ClientsView';
import { PostMakerView } from '@/components/PostMakerView';
import { BrandAssetsView } from '@/components/BrandAssetsView';
import { SettingsView } from '@/components/SettingsView';
import { ClientFormModal } from '@/components/ClientFormModal';
import { GoogleSheetsSyncModal } from '@/components/GoogleSheetsSyncModal';
import { ImportClientPdfModal } from '@/components/ImportClientPdfModal';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';

type NavTab = 'dashboard' | 'clients' | 'post-maker' | 'brand-assets' | 'settings';

export default function AgencyWorkspacePage() {
  const [db, setDb] = useState<AgencyDatabase>(INITIAL_AGENCY_DB);
  const [loadingDb, setLoadingDb] = useState(true);
  const [activeNav, setActiveNav] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Contextual navigation states
  const [selectedClientProfileId, setSelectedClientProfileId] = useState<string | null>(null);
  const [postMakerClientId, setPostMakerClientId] = useState<string | null>(null);
  const [postMakerAssetIds, setPostMakerAssetIds] = useState<string[]>([]);
  const [assetsClientId, setAssetsClientId] = useState<string | null>(null);

  // Modals
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [isClientFormDraft, setIsClientFormDraft] = useState(false);
  const [sheetsModalOpen, setSheetsModalOpen] = useState(false);
  const [pdfImportModalOpen, setPdfImportModalOpen] = useState(false);

  // Google Auth & Sheets Token (in-memory only)
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setAccessToken(token || getAccessToken());
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/workspace')
      .then((res) => res.json())
      .then((data: AgencyDatabase) => {
        if (active && data && Array.isArray(data.clients)) {
          setDb(data);
        }
      })
      .catch(() => {
        // Keep initial seed data on error
      })
      .finally(() => {
        if (active) setLoadingDb(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const persistDb = useCallback((updater: (prev: AgencyDatabase) => AgencyDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      fetch('/api/workspace', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      }).catch((err) => console.error('Failed persisting workspace:', err));
      return next;
    });
  }, []);

  const handleGoogleSignIn = async (): Promise<string | null> => {
    setAuthLoading(true);
    try {
      const res = await googleSignIn();
      setGoogleUser(res.user);
      setAccessToken(res.accessToken);
      return res.accessToken;
    } catch (err) {
      console.error('Google Sign-In error:', err);
      return null;
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleLogout = async () => {
    await logout();
    setGoogleUser(null);
    setAccessToken(null);
  };

  const handleSaveClient = (client: Client) => {
    persistDb((prev) => {
      const exists = prev.clients.some((c) => c.id === client.id);
      const nextClients = exists
        ? prev.clients.map((c) => (c.id === client.id ? client : c))
        : [client, ...prev.clients];
      return { ...prev, clients: nextClients };
    });
    setClientModalOpen(false);
    setEditingClient(null);
    setIsClientFormDraft(false);
  };

  const handleDeleteClients = (clientIds: string[]) => {
    const idSet = new Set(clientIds);
    persistDb((prev) => {
      const removedFolderIds = new Set(
        prev.folders.filter((f) => idSet.has(f.clientId)).map((f) => f.id)
      );
      return {
        ...prev,
        clients: prev.clients.filter((c) => !idSet.has(c.id)),
        folders: prev.folders.filter((f) => !idSet.has(f.clientId)),
        assets: prev.assets.filter(
          (a) => !idSet.has(a.clientId) && !removedFolderIds.has(a.folderId)
        ),
        posts: prev.posts.filter((p) => !idSet.has(p.clientId)),
      };
    });
    if (selectedClientProfileId && idSet.has(selectedClientProfileId)) {
      setSelectedClientProfileId(null);
    }
    if (postMakerClientId && idSet.has(postMakerClientId)) {
      setPostMakerClientId(null);
      setPostMakerAssetIds([]);
    }
    if (assetsClientId && idSet.has(assetsClientId)) {
      setAssetsClientId(null);
    }
  };

  const handleImportClientsFromSheets = (
    imported: Client[],
    meta: { spreadsheetId: string; spreadsheetTitle: string; sheetTabName: string }
  ) => {
    persistDb((prev) => {
      const map = new Map<string, Client>();
      for (const c of prev.clients) {
        map.set(c.id, c);
      }
      for (const inc of imported) {
        map.set(inc.id, inc);
      }
      return {
        ...prev,
        clients: Array.from(map.values()),
        settings: {
          ...prev.settings,
          spreadsheetId: meta.spreadsheetId,
          spreadsheetTitle: meta.spreadsheetTitle,
          sheetTabName: meta.sheetTabName,
          lastSyncedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleUpdateSettings = (partial: Partial<WorkspaceSettings>) => {
    persistDb((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const handleAddFolder = (folder: AssetFolder) => {
    persistDb((prev) => ({
      ...prev,
      folders: [...prev.folders, folder],
    }));
  };

  const handleDeleteFolder = (folderId: string) => {
    persistDb((prev) => ({
      ...prev,
      folders: prev.folders.filter((f) => f.id !== folderId),
      assets: prev.assets.filter((a) => a.folderId !== folderId),
    }));
  };

  const handleAddAsset = (asset: BrandAsset) => {
    persistDb((prev) => ({
      ...prev,
      assets: [asset, ...prev.assets],
    }));
  };

  const handleDeleteAsset = (assetId: string) => {
    persistDb((prev) => ({
      ...prev,
      assets: prev.assets.filter((a) => a.id !== assetId),
    }));
  };

  const handleSavePost = (post: SavedPost) => {
    persistDb((prev) => ({
      ...prev,
      posts: [post, ...prev.posts],
    }));
  };

  const navigateTo = (tab: NavTab) => {
    setActiveNav(tab);
    setMobileMenuOpen(false);
    if (tab !== 'clients') {
      setSelectedClientProfileId(null);
    }
  };

  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'clients', label: 'Clients', icon: Briefcase },
    { id: 'post-maker', label: 'Post Maker', icon: Sparkles },
    { id: 'brand-assets', label: 'Brand Assets', icon: FolderOpen },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const activeClientProfile = db.clients.find(
    (c) => c.id === selectedClientProfileId
  );

  const breadcrumbText = (() => {
    if (activeNav === 'dashboard') return 'Workspace / Dashboard';
    if (activeNav === 'clients') {
      return activeClientProfile
        ? `Workspace / Clients / ${activeClientProfile.brandName}`
        : 'Workspace / Clients';
    }
    if (activeNav === 'post-maker') return 'Workspace / Post Maker';
    if (activeNav === 'brand-assets') return 'Workspace / Brand Assets';
    return 'Workspace / Settings';
  })();

  return (
    <div className="flex min-h-screen bg-[#f8fafc] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-white lg:flex">
        <div>
          <div className="flex h-16 items-center border-b border-slate-200 px-6">
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              {db.settings.agencyName || 'CiptaPostStudio'}
            </button>
          </div>

          <nav className="space-y-1 p-4" aria-label="Navigasi utama">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Workspace Profile & Google Auth */}
        <div className="border-t border-slate-200 p-4 space-y-3">
          {!accessToken ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="mb-2 text-[11px] font-medium text-slate-600">
                Hubungkan Google Sheets
              </p>
              <GoogleSignInButton
                onClick={handleGoogleSignIn}
                disabled={authLoading}
                label="Sign in with Google"
              />
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
              <img
                src="/images/avatar_agency_lead_1795605316337.jpg"
                alt="Pengelola Agensi"
                className="h-9 w-9 shrink-0 rounded-lg object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {googleUser?.displayName || 'Tim Pengelola'}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {googleUser?.email || 'Google Sheets Aktif'}
                </p>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col justify-between bg-white p-4 shadow-xl">
            <div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  {db.settings.agencyName || 'CiptaPostStudio'}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Breadcrumb on Left, Single Primary Action on Right */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate text-xs font-medium text-slate-500">
              {breadcrumbText}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeNav === 'clients' ? (
              <button
                type="button"
                onClick={() => {
                  setEditingClient(null);
                  setClientModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Client
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPostMakerClientId(selectedClientProfileId || db.clients[0]?.id || null);
                  navigateTo('post-maker');
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Buat Postingan
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-8">
          {loadingDb ? (
            <div className="space-y-4">
              <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
              <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
            </div>
          ) : (
            <>
              {activeNav === 'dashboard' && (
                <DashboardView
                  clients={db.clients}
                  posts={db.posts}
                  onOpenClientProfile={(clientId) => {
                    setSelectedClientProfileId(clientId);
                    setActiveNav('clients');
                  }}
                  onStartPostMaker={(clientId) => {
                    setPostMakerClientId(clientId || db.clients[0]?.id || null);
                    setPostMakerAssetIds([]);
                    setActiveNav('post-maker');
                  }}
                  onNavigateClients={() => setActiveNav('clients')}
                />
              )}

              {activeNav === 'clients' && (
                <ClientsView
                  clients={db.clients}
                  folders={db.folders}
                  assets={db.assets}
                  posts={db.posts}
                  selectedClientId={selectedClientProfileId}
                  onSelectClient={setSelectedClientProfileId}
                  onAddClient={() => {
                    setEditingClient(null);
                    setIsClientFormDraft(false);
                    setClientModalOpen(true);
                  }}
                  onEditClient={(client) => {
                    setEditingClient(client);
                    setIsClientFormDraft(false);
                    setClientModalOpen(true);
                  }}
                  onDeleteClients={handleDeleteClients}
                  onOpenSheetsSync={() => setSheetsModalOpen(true)}
                  onOpenPdfImport={() => setPdfImportModalOpen(true)}
                  onOpenPostMaker={(clientId) => {
                    setPostMakerClientId(clientId);
                    setPostMakerAssetIds([]);
                    setActiveNav('post-maker');
                  }}
                  onOpenBrandAssets={(clientId) => {
                    setAssetsClientId(clientId);
                    setActiveNav('brand-assets');
                  }}
                  sheetsLinkedTitle={db.settings.spreadsheetTitle}
                />
              )}

              {activeNav === 'post-maker' && (
                <PostMakerView
                  key={`${postMakerClientId || 'default'}-${postMakerAssetIds.join(',')}`}
                  clients={db.clients}
                  assets={db.assets}
                  initialClientId={postMakerClientId}
                  initialAssetIds={postMakerAssetIds}
                  defaultFormat={db.settings.defaultFormat}
                  onSavePost={handleSavePost}
                  onNavigateClients={() => setActiveNav('clients')}
                />
              )}

              {activeNav === 'brand-assets' && (
                <BrandAssetsView
                  key={assetsClientId || 'default'}
                  clients={db.clients}
                  folders={db.folders}
                  assets={db.assets}
                  initialClientId={assetsClientId}
                  onAddFolder={handleAddFolder}
                  onDeleteFolder={handleDeleteFolder}
                  onAddAsset={handleAddAsset}
                  onDeleteAsset={handleDeleteAsset}
                  onUseInPostMaker={(clientId, assetId) => {
                    setPostMakerClientId(clientId);
                    setPostMakerAssetIds([assetId]);
                    setActiveNav('post-maker');
                  }}
                  onNavigateClients={() => setActiveNav('clients')}
                />
              )}

              {activeNav === 'settings' && (
                <SettingsView
                  settings={db.settings}
                  googleUser={googleUser}
                  accessToken={accessToken}
                  onGoogleSignIn={handleGoogleSignIn}
                  onGoogleLogout={handleGoogleLogout}
                  onOpenSheetsSync={() => setSheetsModalOpen(true)}
                  onSaveSettings={(next) =>
                    persistDb((prev) => ({ ...prev, settings: next }))
                  }
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Modals */}
      {clientModalOpen && (
        <ClientFormModal
          key={`${editingClient?.id || 'new-client'}-${isClientFormDraft ? 'draft' : 'edit'}`}
          open={clientModalOpen}
          initialClient={editingClient}
          isNewDraft={isClientFormDraft}
          onClose={() => {
            setClientModalOpen(false);
            setEditingClient(null);
            setIsClientFormDraft(false);
          }}
          onSave={handleSaveClient}
        />
      )}

      {pdfImportModalOpen && (
        <ImportClientPdfModal
          open={pdfImportModalOpen}
          onClose={() => setPdfImportModalOpen(false)}
          onReviewInForm={(draftClient) => {
            setPdfImportModalOpen(false);
            setEditingClient(draftClient);
            setIsClientFormDraft(true);
            setClientModalOpen(true);
          }}
          onSaveDirectly={(client) => {
            handleSaveClient(client);
            setPdfImportModalOpen(false);
            setSelectedClientProfileId(client.id);
          }}
        />
      )}

      {sheetsModalOpen && (
        <GoogleSheetsSyncModal
          open={sheetsModalOpen}
          onClose={() => setSheetsModalOpen(false)}
          googleUser={googleUser}
          accessToken={accessToken}
          onGoogleSignIn={handleGoogleSignIn}
          clients={db.clients}
          settings={db.settings}
          onImportClients={handleImportClientsFromSheets}
          onUpdateSettings={handleUpdateSettings}
        />
      )}
    </div>
  );
}
