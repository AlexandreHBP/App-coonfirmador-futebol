import { RouterProvider } from "react-router";
import { AuthProvider } from "@/contexts/AuthProvider";
import { router } from "@/config/routes.config";

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}
