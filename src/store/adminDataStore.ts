import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { EstablishmentReport } from '@/mock/establishmentReports';
import type { EventDevelopmentReport } from '@/mock/eventDevelopmentReports';
import type { MagicMembersReport } from '@/mock/magicMembersReports';
import type { ScopeMembersReport } from '@/mock/scopeMembersReports';
import type { Achievement } from '@/mock/achievements';
import type { GrantApplication } from '@/mock/grants';
import type { ReceivedGrant } from '@/mock/receivedGrants';

interface AdminDataState {
  establishmentReports: EstablishmentReport[];
  eventDevelopmentReports: EventDevelopmentReport[];
  magicMembersReports: MagicMembersReport[];
  scopeMembersReports: ScopeMembersReport[];
  achievements: Achievement[];
  grants: GrantApplication[];
  receivedGrants: ReceivedGrant[];
  
  updateEstablishmentReport: (id: string, updates: Partial<EstablishmentReport>) => void;
  updateEventDevelopmentReport: (id: string, updates: Partial<EventDevelopmentReport>) => void;
  updateMagicMembersReport: (id: string, updates: Partial<MagicMembersReport>) => void;
  updateScopeMembersReport: (id: string, updates: Partial<ScopeMembersReport>) => void;
  updateAchievement: (id: string, updates: Partial<Achievement>) => void;
  updateGrant: (id: string, updates: Partial<GrantApplication>) => void;
  updateReceivedGrant: (id: string, updates: Partial<ReceivedGrant>) => void;
}

export const useAdminDataStore = create<AdminDataState>()(
  persist(
    (set) => ({
      establishmentReports: [],
      eventDevelopmentReports: [],
      magicMembersReports: [],
      scopeMembersReports: [],
      achievements: [],
      grants: [],
      receivedGrants: [],

      updateEstablishmentReport: (id, updates) => set((state) => ({
        establishmentReports: state.establishmentReports.map(r => r.id === id ? { ...r, ...updates } : r)
      })),
      updateEventDevelopmentReport: (id, updates) => set((state) => ({
        eventDevelopmentReports: state.eventDevelopmentReports.map(r => r.id === id ? { ...r, ...updates } : r)
      })),
      updateMagicMembersReport: (id, updates) => set((state) => ({
        magicMembersReports: state.magicMembersReports.map(r => r.id === id ? { ...r, ...updates } : r)
      })),
      updateScopeMembersReport: (id, updates) => set((state) => ({
        scopeMembersReports: state.scopeMembersReports.map(r => r.id === id ? { ...r, ...updates } : r)
      })),
      updateAchievement: (id, updates) => set((state) => ({
        achievements: state.achievements.map(r => r.id === id ? { ...r, ...updates } : r)
      })),
      updateGrant: (id, updates) => set((state) => ({
        grants: state.grants.map(r => r.id === id ? { ...r, ...updates } : r)
      })),
      updateReceivedGrant: (id, updates) => set((state) => ({
        receivedGrants: state.receivedGrants.map(r => r.id === id ? { ...r, ...updates } : r)
      })),
    }),
    {
      name: 'admin-data-storage-v2',
    }
  )
);
