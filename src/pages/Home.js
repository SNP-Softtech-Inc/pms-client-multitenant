import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import QuickLinks from "../components/QuickLinks";
import OrganizersList from "../components/Home Components/OrganizersList";
import BillingList from "../components/Home Components/BillingList";
import ChatsList from "../components/Home Components/ChatsList";
import ProposalsList from "../components/Home Components/ProposalsList";
import PendingApprovals from "../components/Home Components/PendingApprovals";
import { accountsAPI } from "../services/api";
import ClientFacingJobs from "../components/Home Components/ClientFacingJobs";
import {
  PageTransition,
  FadeIn,
  HomeItemSkeletonRows,
} from "../components/ui/motion";
// import useShortcuts from "../src/hooks/useShortcuts";
import DocuSealWrapper from "../components/Home Components/DocuSealWrapper";
import DocuSealMultiSigner from "../components/Home Components/DocuSealMultiSigner";
import logger from "../lib/logger";
const ease = [0.16, 1, 0.3, 1];

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.28, ease } },
};

const useSectionHighlight = (ref) => {
  const highlight = useCallback(() => {
    if (!ref.current) return;
    ref.current.scrollIntoView({ behavior: "smooth", block: "start" });
    ref.current.classList.add("ring-2", "ring-primary/40", "ring-offset-2");
    setTimeout(() => {
      ref.current?.classList.remove(
        "ring-2",
        "ring-primary/40",
        "ring-offset-2",
      );
    }, 1800);
  }, [ref]);
  return highlight;
};

const Home = () => {
  const [accountId] = useState(sessionStorage.getItem("accountId"));
  const [accountName, setAccountName] = useState("");
  const [adminUserId, setAdminUserId] = useState("");
  const [accountLoading, setAccountLoading] = useState(true);

  const pendingRef = useRef(null);
  const quickLinksRef = useRef(null);

  const focusPending = useSectionHighlight(pendingRef);
  const focusQuickLinks = useSectionHighlight(quickLinksRef);

  // ✅ Fetch account details (original functionality preserved)
  const fetchAccountDetails = useCallback(async () => {
    if (!accountId) {
      setAccountLoading(false);
      return;
    }
    try {
      setAccountLoading(true);
      const res = await accountsAPI.getAccountById(accountId);
      setAccountName(res.data.accountName);
      setAdminUserId(res.data.adminUserId.emailSyncEmail);
      logger.log("result", res.data);
    } catch (error) {
      logger.error("Error fetching account details:", error);
    } finally {
      setAccountLoading(false);
    }
  }, [accountId]);

  useEffect(() => {
    fetchAccountDetails();
  }, [fetchAccountDetails]);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  })();

  return (
    <PageTransition className="w-full flex-1 min-h-screen bg-background">
      <div className="page-container py-6 sm:py-8 flex flex-col gap-6">
        {/* Greeting (new client design page header) */}
        <FadeIn>
          <div className="flex flex-col gap-1">
            <h1 className="text-[1.625rem] font-semibold leading-tight tracking-tight text-foreground sm:text-[1.75rem]">
              {greeting}
              {accountName ? `, ${accountName}` : ""}
            </h1>

            <p className="text-[0.9375rem] text-muted-foreground">
              Here's what needs your attention today.
            </p>
          </div>
        </FadeIn>

        {/* MAIN GRID */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start"
        >
          {/* LEFT COLUMN */}
          <motion.div
            variants={cardVariants}
            ref={pendingRef}
            className="flex min-w-0 flex-col gap-6 rounded-xl"
          >
            <ClientFacingJobs accountId={accountId} />

            {/* Header */}
            <div className="flex items-center gap-2.5 px-1">
              {/* Live indicator */}
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
              </span>

              <h2 className="text-sm font-semibold text-foreground">
                Waiting for action
              </h2>

              <span className="ml-auto text-xs text-muted-foreground">
                Priority items
              </span>
            </div>

            {/* Content: one card per category */}
            {accountLoading ? (
              <div className="rounded-xl border bg-card shadow-card overflow-hidden">
                <HomeItemSkeletonRows rows={4} />
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
                <OrganizersList accountId={accountId} />
                <BillingList accountId={accountId} />
                <ChatsList accountId={accountId} />
                <ProposalsList accountId={accountId} />
                <DocuSealWrapper accountId={accountId} />
                {/* <DocuSealMultiSigner accountId={accountId} /> */}
                {/* <PendingApprovals
                  accountId={accountId}
                  adminUserId={adminUserId}
                /> */}
              </div>
            )}
          </motion.div>

          {/* RIGHT COLUMN (Quick Links: its own cards) */}
          <motion.div
            variants={cardVariants}
            ref={quickLinksRef}
            className="min-w-0 rounded-xl lg:sticky lg:top-20"
          >
            <QuickLinks accountId={accountId} accountName={accountName} />
          </motion.div>
        </motion.div>
      </div>
    </PageTransition>
  );
};

export default Home;
