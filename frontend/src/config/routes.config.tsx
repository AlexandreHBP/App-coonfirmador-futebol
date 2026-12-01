/** Mapa de rotas (lazy loading). Rotas privadas ficam sob PrivateRoute. */
import { lazy, Suspense, type ReactNode } from "react";
import { createBrowserRouter } from "react-router";
import { PageSpinner } from "@/components/common";
import FullSessionRoute from "@/components/guards/FullSessionRoute";
import GroupAdminRoute from "@/components/guards/GroupAdminRoute";
import PrivateRoute from "@/components/guards/PrivateRoute";
import GroupLayout from "@/components/layouts/GroupLayout";
import MobileLayout from "@/components/layouts/MobileLayout";
import HomeRedirect from "@/pages/HomeRedirect";

const PhoneLoginPage = lazy(() => import("@/pages/auth/PhoneLoginPage"));
const PersonalLinkPage = lazy(() => import("@/pages/auth/PersonalLinkPage"));
const InvitePage = lazy(() => import("@/pages/invites/InvitePage"));
const MyGroupsPage = lazy(() => import("@/pages/groups/MyGroupsPage"));
const CreateGroupPage = lazy(() => import("@/pages/groups/CreateGroupPage"));
const CurrentMatchPage = lazy(() => import("@/pages/match/CurrentMatchPage"));
const MatchHistoryPage = lazy(() => import("@/pages/match/MatchHistoryPage"));
const GroupAdminPage = lazy(() => import("@/pages/admin/GroupAdminPage"));
const MembersPage = lazy(() => import("@/pages/admin/MembersPage"));
const GroupSettingsPage = lazy(() => import("@/pages/admin/GroupSettingsPage"));
const NotificationsPage = lazy(() => import("@/pages/notifications/NotificationsPage"));
const ProfilePage = lazy(() => import("@/pages/profile/ProfilePage"));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));

const page = (node: ReactNode) => <Suspense fallback={<PageSpinner />}>{node}</Suspense>;

export const router = createBrowserRouter([
  { path: "/", element: <HomeRedirect /> },
  { path: "/entrar", element: page(<PhoneLoginPage />) },
  { path: "/link/:token", element: page(<PersonalLinkPage />) },
  { path: "/convite/:code", element: page(<InvitePage />) },
  {
    element: <PrivateRoute />,
    children: [
      {
        element: <MobileLayout />,
        children: [
          { path: "/avisos", element: page(<NotificationsPage />) },
          { path: "/perfil", element: page(<ProfilePage />) },
          {
            element: <FullSessionRoute />,
            children: [
              { path: "/grupos", element: page(<MyGroupsPage />) },
              { path: "/grupos/novo", element: page(<CreateGroupPage />) },
            ],
          },
        ],
      },
      {
        path: "/grupos/:groupId",
        element: <GroupLayout />,
        children: [
          { index: true, element: page(<CurrentMatchPage />) },
          { path: "historico", element: page(<MatchHistoryPage />) },
          {
            element: <GroupAdminRoute />,
            children: [
              { path: "admin", element: page(<GroupAdminPage />) },
              { path: "admin/jogadores", element: page(<MembersPage />) },
              { path: "admin/config", element: page(<GroupSettingsPage />) },
            ],
          },
        ],
      },
    ],
  },
  { path: "*", element: page(<NotFoundPage />) },
]);
