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
import { Link } from "react-router-dom";
import { Upload } from "lucide-react";
import { PageHeader } from "../components/page";
import { Button } from "../components/ui/button";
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
          <PageHeader
            title={`${greeting}${accountName ? `, ${accountName}` : ""}`}
            description="Here's what needs your attention today."
            action={
              <Button asChild size="lg">
                <Link to="/document">
                  <Upload aria-hidden="true" /> Upload documents
                </Link>
              </Button>
            }
          />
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
            className="grid min-w-0 grid-cols-1 items-start gap-6 rounded-xl md:grid-cols-2"
          >
            {/* Design order: work in progress (not in the design, kept), then
                Chats full width, then Billing, Proposals, Organizers, Documents. */}
            <ClientFacingJobs accountId={accountId} />

            {/* Content: one card per category */}
            {accountLoading ? (
              <div className="rounded-xl border bg-card shadow-card overflow-hidden md:col-span-2">
                <HomeItemSkeletonRows rows={4} />
              </div>
            ) : (
              <div className="contents">
                <ChatsList accountId={accountId} />
                <BillingList accountId={accountId} />
                <ProposalsList accountId={accountId} />
                <OrganizersList accountId={accountId} />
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
