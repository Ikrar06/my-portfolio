import type { FeaturedGround } from '@/components/scene/featured'
import { GROUND as AgentHub } from '@/components/scene/studies/agent-hub/meta'
import { GROUND as ChatbotPustu } from '@/components/scene/studies/chatbot-pustu/meta'
import { GROUND as CirebonKuringCafe } from '@/components/scene/studies/cirebon-kuring-cafe/meta'
import { GROUND as DehazingDcpFromScratch } from '@/components/scene/studies/dehazing-dcp-from-scratch/meta'
import { GROUND as EcommerceTrustSimulation } from '@/components/scene/studies/ecommerce-trust-simulation/meta'
import { GROUND as AbsaFinancialNews } from '@/components/scene/studies/absa-financial-news/meta'
import { GROUND as IconnetOpexDashboard } from '@/components/scene/studies/iconnet-opex-dashboard/meta'
import { GROUND as IconnetSalesDashboard } from '@/components/scene/studies/iconnet-sales-dashboard/meta'
import { GROUND as LockinPasswordManager } from '@/components/scene/studies/lockin-password-manager/meta'
import { GROUND as MyfriendsEmergencySosApp } from '@/components/scene/studies/myfriends-emergency-sos-app/meta'
import { GROUND as RestaurantManagementSystemApi } from '@/components/scene/studies/restaurant-management-system-api/meta'
import { GROUND as SelfDrivingCarRl } from '@/components/scene/studies/self-driving-car-rl/meta'
import { GROUND as Sinora } from '@/components/scene/studies/sinora/meta'
import { GROUND as SmartfarmTonasa } from '@/components/scene/studies/smartfarm-tonasa/meta'

/**
 * The case studies with a scene of their own that is not on the landing
 * page's cards, and the ground each stands on: one folder each, with that
 * ground (meta.ts), its story (story.ts) and the component that plays it
 * (scene.tsx, loaded by story-loader.tsx).
 */
export const STUDY_GROUNDS: Record<string, FeaturedGround> = {
  'agent-hub': AgentHub,
  'chatbot-pustu': ChatbotPustu,
  'cirebon-kuring-cafe': CirebonKuringCafe,
  'dehazing-dcp-from-scratch': DehazingDcpFromScratch,
  'ecommerce-trust-simulation': EcommerceTrustSimulation,
  'absa-financial-news': AbsaFinancialNews,
  'iconnet-opex-dashboard': IconnetOpexDashboard,
  'iconnet-sales-dashboard': IconnetSalesDashboard,
  'lockin-password-manager': LockinPasswordManager,
  'myfriends-emergency-sos-app': MyfriendsEmergencySosApp,
  'restaurant-management-system-api': RestaurantManagementSystemApi,
  'self-driving-car-rl': SelfDrivingCarRl,
  sinora: Sinora,
  'smartfarm-tonasa': SmartfarmTonasa,
}
