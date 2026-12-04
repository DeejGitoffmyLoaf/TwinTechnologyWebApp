import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  clearWorkspaceAccessToken,
  db,
  getWorkspaceAccessToken,
  handleFirestoreError,
  OperationType,
  signInWithGoogleWorkspace,
  subscribeAuth,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  DEFAULT_APP_SETTINGS,
  SEED_ADMINS,
  SEED_CATALOG,
  SEED_CLIENTS,
  SEED_JOB_ORDERS,
  SEED_RETAINERS,
  SEED_REVIEWS,
} from '../data/seedData';
import type {
  AdminUser,
  AppSettings,
  ClientRecord,
  ClientReview,
  ClientSite,
  CommunicationLog,
  JobOrder,
  RetainerPlan,
  ReviewSource,
  ServiceCatalogItem,
} from '../types/domain';
import {
  calculateQuoteTotals,
  generatePortalToken,
  generateReferenceCode,
  routeClientReviewStatus,
} from '../utils/quotes';

function stripUndefined<T extends Record<string, any>>(obj: T): Record<string, any> {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function toFirestoreJobOrder(order: JobOrder) {
  const { id: _id, ...rest } = order;
  return stripUndefined(rest);
}

function toPortalView(order: JobOrder) {
  return stripUndefined({
    orderId: order.id,
    referenceCode: order.referenceCode,
    contactName: order.contactName,
    companyName: order.companyName,
    address: order.address,
    city: order.city,
    services: order.services,
    servicePhase: order.servicePhase,
    timeline: order.timeline,
    description: order.description,
    status: order.status,
    scheduledDate: order.scheduledDate,
    quotedTotal: order.quotedTotal,
    depositAmount: order.depositAmount,
    depositPaid: order.depositPaid,
    totalPaid: order.totalPaid,
    lineItems: order.lineItems,
    tasks: order.tasks,
    mediaAssets: order.mediaAssets.filter((m) => m.showInClientPortal),
    clientSignatureData: order.clientSignatureData,
    signedByName: order.signedByName,
    signedAt: order.signedAt,
    reviewSubmitted: order.reviewSubmitted ?? false,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  });
}

function toFirestoreClient(client: ClientRecord) {
  const { id: _id, sites: _sites, ...rest } = client;
  return stripUndefined(rest);
}

function toFirestoreReview(review: ClientReview) {
  const { id: _id, ...rest } = review;
  return stripUndefined(rest);
}

export interface SubmitJobOrderInput {
  contactName: string;
  companyName?: string;
  email: string;
  phone: string;
  propertyType: string;
  address: string;
  city: string;
  county: string;
  services: JobOrder['services'];
  servicePhase: JobOrder['servicePhase'];
  timeline: string;
  scopeDetails?: Record<string, string | number | boolean>;
  description: string;
  mediaAssets?: JobOrder['mediaAssets'];
}

export interface SubmitReviewInput {
  jobOrderId?: string;
  portalToken?: string;
  clientId?: string;
  reviewerName: string;
  companyName?: string;
  city: string;
  serviceCategory: string;
  rating: number;
  title: string;
  body: string;
  allowPublicDisplay: boolean;
  source?: ReviewSource;
}

interface AppDataContextValue {
  user: User | null;
  accessToken: string | null;
  authReady: boolean;
  isAdmin: boolean;
  isDemoMode: boolean;
  loadingPublic: boolean;
  loadingAdmin: boolean;
  admins: AdminUser[];
  clients: ClientRecord[];
  orders: JobOrder[];
  reviews: ClientReview[];
  retainers: RetainerPlan[];
  catalog: ServiceCatalogItem[];
  settings: AppSettings;
  signInGoogle: () => Promise<void>;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  signOutUser: () => Promise<void>;
  refreshPublicData: () => Promise<void>;
  refreshAdminData: () => Promise<void>;
  seedFirestoreDemoData: () => Promise<void>;
  submitJobOrder: (input: SubmitJobOrderInput) => Promise<{
    orderId: string;
    referenceCode: string;
    portalToken: string;
  }>;
  fetchPortalView: (token: string) => Promise<JobOrder | null>;
  approveAndSignPortalQuote: (
    token: string,
    signedByName: string,
    signatureData: string
  ) => Promise<JobOrder>;
  recordPortalPayment: (
    token: string,
    amount: number,
    paymentType: 'DEPOSIT' | 'BALANCE'
  ) => Promise<JobOrder>;
  submitClientReview: (input: SubmitReviewInput) => Promise<ClientReview>;
  updateJobOrder: (order: JobOrder) => Promise<void>;
  createDirectJobOrder: (input: SubmitJobOrderInput & { clientId?: string; siteId?: string }) => Promise<JobOrder>;
  linkOrCreateClientFromOrder: (order: JobOrder) => Promise<ClientRecord>;
  logCommunication: (
    orderId: string,
    log: Omit<CommunicationLog, 'id' | 'createdAt'>
  ) => Promise<void>;
  moderateReview: (
    reviewId: string,
    updates: Partial<Pick<ClientReview, 'status' | 'isFeatured' | 'ownerReply' | 'ownerRepliedAt'>>
  ) => Promise<void>;
  importLegacyReview: (
    review: Omit<ClientReview, 'id' | 'createdAt'>
  ) => Promise<ClientReview>;
  saveClient: (client: ClientRecord) => Promise<void>;
  saveClientSite: (clientId: string, site: ClientSite) => Promise<void>;
  saveRetainer: (retainer: RetainerPlan) => Promise<void>;
  saveCatalogItem: (item: ServiceCatalogItem) => Promise<void>;
  saveAppSettings: (settings: AppSettings) => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const [loadingPublic, setLoadingPublic] = useState(true);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  const [admins] = useState<AdminUser[]>(SEED_ADMINS);
  const [clients, setClients] = useState<ClientRecord[]>(SEED_CLIENTS);
  const [orders, setOrders] = useState<JobOrder[]>(SEED_JOB_ORDERS);
  const [reviews, setReviews] = useState<ClientReview[]>(SEED_REVIEWS);
  const [retainers, setRetainers] = useState<RetainerPlan[]>(SEED_RETAINERS);
  const [catalog, setCatalog] = useState<ServiceCatalogItem[]>(SEED_CATALOG);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);

  const isAdmin = Boolean(user && user.emailVerified);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = subscribeAuth((u, tok) => {
      setUser(u);
      setAccessToken(tok ?? getWorkspaceAccessToken());
      setAuthReady(true);
      if (u) {
        setIsDemoMode(false);
      }
    });
    return () => unsub();
  }, []);

  const refreshPublicData = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const pubReviewsQuery = query(
        collection(db, 'reviews'),
        where('status', '==', 'PUBLISHED')
      );
      const [revSnap, catSnap, setSnap] = await Promise.all([
        getDocs(pubReviewsQuery),
        getDocs(collection(db, 'serviceCatalog')),
        getDoc(doc(db, 'publicSettings', 'default')),
      ]);

      if (!revSnap.empty) {
        const fsReviews: ClientReview[] = revSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ClientReview, 'id'>),
        }));
        setReviews((prev) => {
          const nonPub = prev.filter((r) => r.status !== 'PUBLISHED');
          const byId: Record<string, ClientReview> = {};
          for (const r of fsReviews) byId[r.id] = r;
          for (const r of nonPub) if (!byId[r.id]) byId[r.id] = r;
          return Object.values(byId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        });
      }

      if (!catSnap.empty) {
        setCatalog(
          catSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ServiceCatalogItem, 'id'>),
          }))
        );
      }

      if (setSnap.exists()) {
        setSettings(setSnap.data() as AppSettings);
      }
    } catch (err) {
      console.warn('Public Firestore sync fell back to local seed dataset:', err);
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  const seedFirestoreDemoData = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const batch = writeBatch(db);
      for (const adm of SEED_ADMINS) {
        const { id: _id, ...admBody } = adm;
        batch.set(doc(db, 'admins', adm.uid), stripUndefined(admBody));
      }
      if (auth.currentUser.email) {
        batch.set(doc(db, 'admins', auth.currentUser.uid), {
          uid: auth.currentUser.uid,
          name: auth.currentUser.displayName || 'Twin Technologies Admin',
          email: auth.currentUser.email,
          role: 'ADMIN',
          createdAt: new Date().toISOString(),
        });
      }
      for (const client of SEED_CLIENTS) {
        batch.set(doc(db, 'clients', client.id), toFirestoreClient(client));
        for (const site of client.sites) {
          batch.set(doc(db, 'clients', client.id, 'sites', site.id), stripUndefined(site));
        }
      }
      for (const order of SEED_JOB_ORDERS) {
        batch.set(doc(db, 'jobOrders', order.id), toFirestoreJobOrder(order));
        batch.set(doc(db, 'portalViews', order.portalToken), toPortalView(order));
      }
      for (const rev of SEED_REVIEWS) {
        batch.set(doc(db, 'reviews', rev.id), toFirestoreReview(rev));
      }
      for (const ret of SEED_RETAINERS) {
        const { id: _id, ...retBody } = ret;
        batch.set(doc(db, 'retainers', ret.id), stripUndefined(retBody));
      }
      for (const item of SEED_CATALOG) {
        const { id: _id, ...itemBody } = item;
        batch.set(doc(db, 'serviceCatalog', item.id), stripUndefined(itemBody));
      }
      batch.set(doc(db, 'publicSettings', 'default'), DEFAULT_APP_SETTINGS);
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seedBatch');
    }
  }, []);

  const refreshAdminData = useCallback(async () => {
    if (!auth.currentUser) return;
    setLoadingAdmin(true);
    try {
      const [ordSnap, cliSnap, revSnap, retSnap, catSnap, setSnap] = await Promise.all([
        getDocs(collection(db, 'jobOrders')),
        getDocs(collection(db, 'clients')),
        getDocs(collection(db, 'reviews')),
        getDocs(collection(db, 'retainers')),
        getDocs(collection(db, 'serviceCatalog')),
        getDoc(doc(db, 'publicSettings', 'default')),
      ]);

      // If Firestore hasn't been seeded yet, seed once automatically
      if (ordSnap.empty && cliSnap.empty) {
        await seedFirestoreDemoData();
        setOrders(SEED_JOB_ORDERS);
        setClients(SEED_CLIENTS);
        setReviews(SEED_REVIEWS);
        setRetainers(SEED_RETAINERS);
        setCatalog(SEED_CATALOG);
        setSettings(DEFAULT_APP_SETTINGS);
        return;
      }

      if (!ordSnap.empty) {
        setOrders(
          ordSnap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<JobOrder, 'id'>) }))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        );
      }

      if (!cliSnap.empty) {
        const loadedClients: ClientRecord[] = await Promise.all(
          cliSnap.docs.map(async (d) => {
            const sitesSnap = await getDocs(collection(db, 'clients', d.id, 'sites'));
            const sites: ClientSite[] = sitesSnap.docs.map((s) => ({
              id: s.id,
              ...(s.data() as Omit<ClientSite, 'id'>),
            }));
            return {
              id: d.id,
              ...(d.data() as Omit<ClientRecord, 'id' | 'sites'>),
              sites,
            };
          })
        );
        setClients(loadedClients);
      }

      if (!revSnap.empty) {
        setReviews(
          revSnap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<ClientReview, 'id'>) }))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        );
      }

      if (!retSnap.empty) {
        setRetainers(
          retSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<RetainerPlan, 'id'>),
          }))
        );
      }

      if (!catSnap.empty) {
        setCatalog(
          catSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ServiceCatalogItem, 'id'>),
          }))
        );
      }

      if (setSnap.exists()) {
        setSettings(setSnap.data() as AppSettings);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'adminCollections');
    } finally {
      setLoadingAdmin(false);
    }
  }, [seedFirestoreDemoData]);

  useEffect(() => {
    void refreshPublicData();
  }, [refreshPublicData]);

  useEffect(() => {
    if (isAdmin) {
      void refreshAdminData();
    }
  }, [isAdmin, refreshAdminData]);

  const signInGoogle = useCallback(async () => {
    const res = await signInWithGoogleWorkspace();
    setUser(res.user);
    setAccessToken(res.accessToken);
    setIsDemoMode(false);
  }, []);

  const enterDemoMode = useCallback(() => {
    setIsDemoMode(true);
  }, []);

  const exitDemoMode = useCallback(() => {
    setIsDemoMode(false);
  }, []);

  const signOutUser = useCallback(async () => {
    await auth.signOut();
    clearWorkspaceAccessToken();
    setUser(null);
    setAccessToken(null);
    setIsDemoMode(false);
  }, []);

  const submitJobOrder = useCallback(
    async (input: SubmitJobOrderInput) => {
      const now = new Date().toISOString();
      const orderId = `order-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const seq = orders.length + 109;
      const referenceCode = generateReferenceCode(seq, 2026);
      const portalToken = generatePortalToken(32);

      const newOrder: JobOrder = {
        id: orderId,
        referenceCode,
        portalToken,
        contactName: input.contactName.trim(),
        companyName: input.companyName?.trim() || undefined,
        email: input.email.trim(),
        phone: input.phone.trim(),
        address: input.address.trim(),
        city: input.city.trim(),
        county: input.county.trim(),
        propertyType: input.propertyType,
        services: input.services,
        servicePhase: input.servicePhase,
        timeline: input.timeline,
        scopeDetails: input.scopeDetails,
        description: input.description.trim(),
        status: 'PENDING_REVIEW',
        priority: input.timeline.includes('Emergency') ? 'EMERGENCY' : 'NORMAL',
        estimatedInternalCost: 0,
        quotedTotal: 0,
        depositAmount: 0,
        depositPaid: false,
        totalPaid: 0,
        lineItems: [],
        tasks: [],
        mediaAssets: input.mediaAssets ?? [],
        communications: [],
        createdAt: now,
        updatedAt: now,
      };

      setOrders((prev) => [newOrder, ...prev]);

      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'jobOrders', orderId), toFirestoreJobOrder(newOrder));
        batch.set(doc(db, 'portalViews', portalToken), toPortalView(newOrder));
        await batch.commit();
      } catch (err) {
        console.warn('Firestore write deferred/fallback:', err);
      }

      return { orderId, referenceCode, portalToken };
    },
    [orders.length]
  );

  const fetchPortalView = useCallback(
    async (token: string): Promise<JobOrder | null> => {
      const localMatch = orders.find((o) => o.portalToken === token);
      try {
        const snap = await Promise.race([
          getDoc(doc(db, 'portalViews', token)),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), localMatch ? 500 : 1800)),
        ]);
        if (snap && snap.exists()) {
          const pv = snap.data() as any;
          return {
            id: pv.orderId,
            referenceCode: pv.referenceCode,
            portalToken: token,
            contactName: pv.contactName,
            companyName: pv.companyName,
            email: localMatch?.email || '',
            phone: localMatch?.phone || '',
            address: pv.address,
            city: pv.city || '',
            county: localMatch?.county || '',
            propertyType: localMatch?.propertyType || 'Commercial',
            services: pv.services || [],
            servicePhase: pv.servicePhase || 'New Installation',
            timeline: pv.timeline || '',
            description: pv.description || '',
            status: pv.status,
            priority: localMatch?.priority || 'NORMAL',
            scheduledDate: pv.scheduledDate,
            estimatedInternalCost: localMatch?.estimatedInternalCost || 0,
            quotedTotal: pv.quotedTotal || 0,
            depositAmount: pv.depositAmount || 0,
            depositPaid: Boolean(pv.depositPaid),
            totalPaid: pv.totalPaid || 0,
            clientSignatureData: pv.clientSignatureData,
            signedByName: pv.signedByName,
            signedAt: pv.signedAt,
            reviewSubmitted: Boolean(pv.reviewSubmitted),
            lineItems: pv.lineItems || [],
            tasks: pv.tasks || [],
            mediaAssets: pv.mediaAssets || [],
            communications: localMatch?.communications || [],
            createdAt: pv.createdAt,
            updatedAt: pv.updatedAt,
          };
        }
      } catch (err) {
        console.warn('Portal fetch fallback to seed order:', err);
      }
      return localMatch ?? null;
    },
    [orders]
  );

  const approveAndSignPortalQuote = useCallback(
    async (token: string, signedByName: string, signatureData: string): Promise<JobOrder> => {
      const current = await fetchPortalView(token);
      if (!current) throw new Error('Portal record not found');
      const now = new Date().toISOString();
      const updated: JobOrder = {
        ...current,
        status: 'APPROVED',
        signedByName,
        clientSignatureData: signatureData,
        signedAt: now,
        updatedAt: now,
      };

      setOrders((prev) => prev.map((o) => (o.portalToken === token ? updated : o)));

      try {
        await updateDoc(doc(db, 'portalViews', token), {
          status: 'APPROVED',
          signedByName,
          clientSignatureData: signatureData,
          signedAt: now,
          updatedAt: now,
        });
        if (isAdmin) {
          await updateDoc(doc(db, 'jobOrders', current.id), {
            status: 'APPROVED',
            signedByName,
            clientSignatureData: signatureData,
            signedAt: now,
            updatedAt: now,
          });
        }
      } catch (err) {
        console.warn('Portal signature sync note:', err);
      }
      return updated;
    },
    [fetchPortalView, isAdmin]
  );

  const recordPortalPayment = useCallback(
    async (token: string, amount: number, paymentType: 'DEPOSIT' | 'BALANCE'): Promise<JobOrder> => {
      const current = await fetchPortalView(token);
      if (!current) throw new Error('Portal record not found');
      const now = new Date().toISOString();
      const newTotalPaid = Math.min(
        current.quotedTotal || amount,
        Math.round(((current.totalPaid || 0) + amount) * 100) / 100
      );
      const depositPaid = paymentType === 'DEPOSIT' ? true : current.depositPaid || newTotalPaid >= current.depositAmount;
      const updated: JobOrder = {
        ...current,
        depositPaid,
        totalPaid: newTotalPaid,
        updatedAt: now,
      };

      setOrders((prev) => prev.map((o) => (o.portalToken === token ? updated : o)));

      try {
        await updateDoc(doc(db, 'portalViews', token), {
          depositPaid,
          totalPaid: newTotalPaid,
          updatedAt: now,
        });
        if (isAdmin) {
          await updateDoc(doc(db, 'jobOrders', current.id), {
            depositPaid,
            totalPaid: newTotalPaid,
            updatedAt: now,
          });
        }
      } catch (err) {
        console.warn('Portal payment sync note:', err);
      }
      return updated;
    },
    [fetchPortalView, isAdmin]
  );

  const submitClientReview = useCallback(
    async (input: SubmitReviewInput): Promise<ClientReview> => {
      const now = new Date().toISOString();
      const id = `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const status = routeClientReviewStatus(input.rating);

      const newReview: ClientReview = {
        id,
        jobOrderId: input.jobOrderId,
        clientId: input.clientId,
        reviewerName: input.reviewerName.trim(),
        companyName: input.companyName?.trim() || undefined,
        city: input.city.trim(),
        serviceCategory: input.serviceCategory,
        rating: Math.round(input.rating),
        title: input.title.trim(),
        body: input.body.trim(),
        allowPublicDisplay: input.allowPublicDisplay,
        status,
        isFeatured: false,
        source: input.source ?? 'PUBLIC_FORM',
        createdAt: now,
      };

      setReviews((prev) => [newReview, ...prev]);

      if (input.portalToken) {
        setOrders((prev) =>
          prev.map((o) =>
            o.portalToken === input.portalToken ? { ...o, reviewSubmitted: true } : o
          )
        );
      }

      try {
        await setDoc(doc(db, 'reviews', id), toFirestoreReview(newReview));
        if (input.portalToken) {
          await updateDoc(doc(db, 'portalViews', input.portalToken), {
            reviewSubmitted: true,
            updatedAt: now,
          });
        }
      } catch (err) {
        console.warn('Review Firestore sync note:', err);
      }

      return newReview;
    },
    []
  );

  const updateJobOrder = useCallback(
    async (order: JobOrder) => {
      const totals = calculateQuoteTotals(order.lineItems, settings.defaultDepositPercent);
      const next: JobOrder = {
        ...order,
        estimatedInternalCost:
          order.lineItems.length > 0 ? totals.internalCostTotal : order.estimatedInternalCost,
        quotedTotal: order.lineItems.length > 0 ? totals.subtotal : order.quotedTotal,
        depositAmount:
          order.lineItems.length > 0 ? totals.depositAmount : order.depositAmount,
        updatedAt: new Date().toISOString(),
      };

      setOrders((prev) => prev.map((o) => (o.id === next.id ? next : o)));

      if (isAdmin) {
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'jobOrders', next.id), toFirestoreJobOrder(next));
          batch.set(doc(db, 'portalViews', next.portalToken), toPortalView(next));
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `jobOrders/${next.id}`);
        }
      }
    },
    [isAdmin, settings.defaultDepositPercent]
  );

  const createDirectJobOrder = useCallback(
    async (input: SubmitJobOrderInput & { clientId?: string; siteId?: string }): Promise<JobOrder> => {
      const now = new Date().toISOString();
      const orderId = `order-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const referenceCode = generateReferenceCode(orders.length + 109, 2026);
      const portalToken = generatePortalToken(32);

      const newOrder: JobOrder = {
        id: orderId,
        referenceCode,
        portalToken,
        clientId: input.clientId,
        siteId: input.siteId,
        contactName: input.contactName.trim(),
        companyName: input.companyName?.trim() || undefined,
        email: input.email.trim(),
        phone: input.phone.trim(),
        address: input.address.trim(),
        city: input.city.trim(),
        county: input.county.trim(),
        propertyType: input.propertyType,
        services: input.services,
        servicePhase: input.servicePhase,
        timeline: input.timeline,
        scopeDetails: input.scopeDetails,
        description: input.description.trim(),
        status: 'PENDING_REVIEW',
        priority: input.timeline.includes('Emergency') ? 'EMERGENCY' : 'NORMAL',
        estimatedInternalCost: 0,
        quotedTotal: 0,
        depositAmount: 0,
        depositPaid: false,
        totalPaid: 0,
        lineItems: [],
        tasks: [],
        mediaAssets: input.mediaAssets ?? [],
        communications: [],
        createdAt: now,
        updatedAt: now,
      };

      setOrders((prev) => [newOrder, ...prev]);

      if (isAdmin) {
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'jobOrders', orderId), toFirestoreJobOrder(newOrder));
          batch.set(doc(db, 'portalViews', portalToken), toPortalView(newOrder));
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `jobOrders/${orderId}`);
        }
      }
      return newOrder;
    },
    [isAdmin, orders.length]
  );

  const linkOrCreateClientFromOrder = useCallback(
    async (order: JobOrder): Promise<ClientRecord> => {
      const existing = clients.find(
        (c) =>
          c.email.toLowerCase() === order.email.toLowerCase() ||
          (order.companyName &&
            c.companyName?.toLowerCase() === order.companyName.toLowerCase())
      );

      if (existing) {
        if (order.clientId !== existing.id) {
          await updateJobOrder({ ...order, clientId: existing.id });
        }
        return existing;
      }

      const now = new Date().toISOString();
      const clientId = `client-${Date.now()}`;
      const siteId = `site-${Date.now()}`;
      const newSite: ClientSite = {
        id: siteId,
        clientId,
        siteName: order.companyName ? `${order.companyName} — ${order.city}` : `${order.contactName} Site`,
        address: order.address,
        city: order.city,
        county: order.county,
        state: 'PA',
        zip: '',
        lat: order.lat ?? 40.2732,
        lng: order.lng ?? -76.8867,
      };
      const newClient: ClientRecord = {
        id: clientId,
        companyName: order.companyName,
        primaryContactName: order.contactName,
        email: order.email,
        phone: order.phone,
        billingAddress: `${order.address}, ${order.city}, PA`,
        clientType: order.propertyType.toLowerCase().includes('residential')
          ? 'RESIDENTIAL'
          : 'COMMERCIAL',
        leadSource: 'Direct Web Intake',
        internalNotes: '',
        sites: [newSite],
        createdAt: now,
        updatedAt: now,
      };

      setClients((prev) => [newClient, ...prev]);

      if (isAdmin) {
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'clients', clientId), toFirestoreClient(newClient));
          batch.set(doc(db, 'clients', clientId, 'sites', siteId), stripUndefined(newSite));
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `clients/${clientId}`);
        }
      }

      await updateJobOrder({ ...order, clientId, siteId });
      return newClient;
    },
    [clients, isAdmin, updateJobOrder]
  );

  const logCommunication = useCallback(
    async (orderId: string, log: Omit<CommunicationLog, 'id' | 'createdAt'>) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;
      const entry: CommunicationLog = {
        ...log,
        id: `comm-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      await updateJobOrder({
        ...target,
        communications: [entry, ...target.communications],
      });
    },
    [orders, updateJobOrder]
  );

  const moderateReview = useCallback(
    async (
      reviewId: string,
      updates: Partial<Pick<ClientReview, 'status' | 'isFeatured' | 'ownerReply' | 'ownerRepliedAt'>>
    ) => {
      let updatedReview: ClientReview | null = null;
      setReviews((prev) =>
        prev.map((r) => {
          if (r.id !== reviewId) return r;
          updatedReview = { ...r, ...updates };
          return updatedReview;
        })
      );

      if (isAdmin && updatedReview) {
        try {
          await setDoc(doc(db, 'reviews', reviewId), toFirestoreReview(updatedReview));
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `reviews/${reviewId}`);
        }
      }
    },
    [isAdmin]
  );

  const importLegacyReview = useCallback(
    async (review: Omit<ClientReview, 'id' | 'createdAt'>): Promise<ClientReview> => {
      const newRev: ClientReview = {
        ...review,
        id: `rev-import-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setReviews((prev) => [newRev, ...prev]);
      if (isAdmin) {
        try {
          await setDoc(doc(db, 'reviews', newRev.id), toFirestoreReview(newRev));
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `reviews/${newRev.id}`);
        }
      }
      return newRev;
    },
    [isAdmin]
  );

  const saveClient = useCallback(
    async (client: ClientRecord) => {
      const updated = { ...client, updatedAt: new Date().toISOString() };
      setClients((prev) => {
        const exists = prev.some((c) => c.id === updated.id);
        return exists
          ? prev.map((c) => (c.id === updated.id ? updated : c))
          : [updated, ...prev];
      });
      if (isAdmin) {
        try {
          await setDoc(doc(db, 'clients', updated.id), toFirestoreClient(updated));
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `clients/${updated.id}`);
        }
      }
    },
    [isAdmin]
  );

  const saveClientSite = useCallback(
    async (clientId: string, site: ClientSite) => {
      setClients((prev) =>
        prev.map((c) => {
          if (c.id !== clientId) return c;
          const exists = c.sites.some((s) => s.id === site.id);
          return {
            ...c,
            sites: exists
              ? c.sites.map((s) => (s.id === site.id ? site : s))
              : [...c.sites, site],
          };
        })
      );
      if (isAdmin) {
        try {
          await setDoc(
            doc(db, 'clients', clientId, 'sites', site.id),
            stripUndefined(site)
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `clients/${clientId}/sites/${site.id}`);
        }
      }
    },
    [isAdmin]
  );

  const saveRetainer = useCallback(
    async (retainer: RetainerPlan) => {
      setRetainers((prev) => {
        const exists = prev.some((r) => r.id === retainer.id);
        return exists
          ? prev.map((r) => (r.id === retainer.id ? retainer : r))
          : [retainer, ...prev];
      });
      if (isAdmin) {
        try {
          const { id: _id, ...body } = retainer;
          await setDoc(doc(db, 'retainers', retainer.id), stripUndefined(body));
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `retainers/${retainer.id}`);
        }
      }
    },
    [isAdmin]
  );

  const saveCatalogItem = useCallback(
    async (item: ServiceCatalogItem) => {
      setCatalog((prev) => {
        const exists = prev.some((c) => c.id === item.id);
        return exists ? prev.map((c) => (c.id === item.id ? item : c)) : [item, ...prev];
      });
      if (isAdmin) {
        try {
          const { id: _id, ...body } = item;
          await setDoc(doc(db, 'serviceCatalog', item.id), stripUndefined(body));
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `serviceCatalog/${item.id}`);
        }
      }
    },
    [isAdmin]
  );

  const saveAppSettings = useCallback(
    async (nextSettings: AppSettings) => {
      setSettings(nextSettings);
      if (isAdmin) {
        try {
          await setDoc(doc(db, 'publicSettings', 'default'), nextSettings);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'publicSettings/default');
        }
      }
    },
    [isAdmin]
  );

  return (
    <AppDataContext.Provider
      value={{
        user,
        accessToken,
        authReady,
        isAdmin,
        isDemoMode,
        loadingPublic,
        loadingAdmin,
        admins,
        clients,
        orders,
        reviews,
        retainers,
        catalog,
        settings,
        signInGoogle,
        enterDemoMode,
        exitDemoMode,
        signOutUser,
        refreshPublicData,
        refreshAdminData,
        seedFirestoreDemoData,
        submitJobOrder,
        fetchPortalView,
        approveAndSignPortalQuote,
        recordPortalPayment,
        submitClientReview,
        updateJobOrder,
        createDirectJobOrder,
        linkOrCreateClientFromOrder,
        logCommunication,
        moderateReview,
        importLegacyReview,
        saveClient,
        saveClientSite,
        saveRetainer,
        saveCatalogItem,
        saveAppSettings,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
};

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used within AppDataProvider');
  }
  return ctx;
}
