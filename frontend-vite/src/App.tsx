import { RouterProvider } from "react-router";
import { Toaster } from "./components/ui/toaster";
import { router } from "./routes";

function App() {
  return (
    <>
      <RouterProvider router={router} />
      {/* Outside the router so toasts survive navigation (e.g. "Session expired" after the redirect). */}
      <Toaster />
    </>
  );
}
export default App;
