import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Dashboard from "./Dashboard";
import LoginPage from "./login-signup/Signin";

import ForgotPassword from "./login-signup/ForgotPassword";
import ResetPassword from "./login-signup/ResetPassword";
import UpdatePassword from "./login-signup/ActivateAccount";

// pages
import Home from "./pages/Home";
import ProtectedRoute from "./context/ProtecteRoute";
import Document from "./pages/Document/Document";
import ChatTasks from "./pages/Chat&Tasks/ChatTasks";
import Organizers from "./pages/Organizers/Organizers";
import Proposals from "./pages/Proposals/Proposals";
import Invoice from "./pages/Billing/Invoice";
import Settings from "./pages/Settings";
// /updatechat/:_id (links from Home) now opens the chat on Chats & Tasks
import { UpdateChatRedirect } from "./pages/Chat&Tasks/ChatTasks";
import PayInvoice from "./pages/Billing/PayInvoice";
import TrashedDocs from "./docs-management/TrashedDocs";
import DocsFolderTree from "./docs-management/DocsFolderTree";
import Billing from "./pages/Billing/Billing";
import Payment from "./pages/Billing/Payment";
const App = () => {
  return (
    <Routes>
      {/* AUTH */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route path="/updatepassword/:token" element={<UpdatePassword />} />

      {/* DASHBOARD LAYOUT */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      >
        <Route
          path="home"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />
        <Route
          path="document"
          element={
            <ProtectedRoute>
              <DocsFolderTree />
            </ProtectedRoute>
          }
        />
        <Route
          path="trashDocs"
          element={
            <ProtectedRoute>
              <TrashedDocs />
            </ProtectedRoute>
          }
        />
        <Route
          path="chatstasks"
          element={
            <ProtectedRoute>
              <ChatTasks />
            </ProtectedRoute>
          }
        />
        <Route
          path="updatechat/:_id"
          element={
            <ProtectedRoute>
              <UpdateChatRedirect />
            </ProtectedRoute>
          }
        />
        <Route
          path="organizers"
          element={
            <ProtectedRoute>
              <Organizers />
            </ProtectedRoute>
          }
        />
        <Route
          path="proposalsels"
          element={
            <ProtectedRoute>
              <Proposals />
            </ProtectedRoute>
          }
        />
        {/* <Route
          path="billing"
          element={
            <ProtectedRoute>
              <Invoice />
            </ProtectedRoute>
          }
        /> */}

        <Route path="billing" element={<Billing />}>
    <Route index element={<Invoice/>} />
    <Route path="invoices" element={<Invoice />} />
    <Route path="payments" element={<Payment/>} />
</Route>
        <Route
          path="payinvoice"
          element={
            <ProtectedRoute>
              <PayInvoice />
            </ProtectedRoute>
          }
        />
        <Route
          path="settings"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* default */}
      {/* <Route path="/" element={<Navigate to="/home" />} /> */}
      <Route index element={<Navigate to="home" />} />
    </Routes>
  );
};

export default App;
