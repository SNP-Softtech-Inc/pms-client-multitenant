import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { ToastProvider } from "./hooks/useToast";
// import { ToastProvider } from "./hooks/useToast";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/Context";
import { AppearanceProvider } from "./context/AppearanceContext";
import { Toaster } from "./components/ui/sonner";
// import { ToastContainer } from "material-react-toastify";
import "material-react-toastify/dist/ReactToastify.css";
const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <BrowserRouter basename={process.env.REACT_APP_BASE_PATH}>
    <AppearanceProvider>
     <ToastProvider>
    <AuthProvider>
    
      <App />
      {/* sonner toasts (new design). Pages move here from useToast as they are migrated. */}
      <Toaster />
    
    </AuthProvider>
    </ToastProvider>
    </AppearanceProvider>
  </BrowserRouter>
);