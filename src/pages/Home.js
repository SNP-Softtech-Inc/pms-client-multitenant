import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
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
import HomeSummary, { formatMoney } from "../components/home/HomeSummary";
import RecentlyCompleted from "../components/home/RecentlyCompleted";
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

  // Counts reported by each list once it has loaded (null until then), for the
  // design's count cards. Display only: no extra requests.
  const [summary, setSummary] = useState({ chats: null, invoices: null, proposals: null, organizers: null, documents: null });
  const report = useCallback((key) => (value) => setSummary((s) => ({ ...s, [key]: value })), []);
  const onChats = useCallback((v) => report("chats")(v), [report]);
  const onInvoices = useCallback((v) => report("invoices")(v), [report]);
  const onProposals = useCallback((v) => report("proposals")(v), [report]);
  const onOrganizers = useCallback((v) => report("organizers")(v), [report]);
  const onDocuments = useCallback((v) => report("documents")(v), [report]);

  const cards = {
    chats: summary.chats && { value: summary.chats.unread, extra: "unread" },
    invoices: summary.invoices && { value: formatMoney(summary.invoices.amount), extra: "due" },
    proposals: summary.proposals && { value: summary.proposals.count, extra: "to sign" },
    organizers: summary.organizers && { value: summary.organizers.count, extra: "to finish" },
    documents: summary.documents && { value: summary.documents.count, extra: "to sign or approve" },
  };
  const allLoaded = Object.values(summary).every(Boolean);
  const total = allLoaded ? Object.values(summary).reduce((sum, v) => sum + (v.count || 0), 0) : null;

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
      {/* Same frame as the design's <main> (AppLayout.jsx): width, padding,
          gaps, and 16px base text (the rest of the portal is still 14px).
          v1.40.0: on big monitors (≥1536px) it keeps growing - the design
          stops at 1440px, which left wide empty margins at 1920px. */}
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-6 px-4 py-6 text-base sm:gap-8 sm:px-8 sm:py-10 2xl:max-w-[1760px] 2xl:px-10 min-[2240px]:max-w-[2080px]">
        {/* Greeting (new client design page header) */}
        <FadeIn>
          <PageHeader
            title={`${greeting}${accountName ? `, ${accountName}` : ""}`}
            description={
              total === null ? (
                "Here's what needs your attention today."
              ) : total ? (
                <>
                  <strong className="font-semibold text-foreground">
                    {total} {total === 1 ? "thing" : "things"}
                  </strong>{" "}
                  {total === 1 ? "needs" : "need"} your attention
                </>
              ) : (
                "You’re all caught up."
              )
            }
            action={
              <Button asChild size="lg">
                <Link to="/document">
                  <Upload aria-hidden="true" /> Upload documents
                </Link>
              </Button>
            }
          />
        </FadeIn>

        {/* Count cards (design), display only */}
        <HomeSummary values={cards} />

        {/* MAIN GRID */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] 2xl:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start"
        >
          {/* LEFT COLUMN */}
          <motion.div
            variants={cardVariants}
            ref={pendingRef}
            className="grid min-w-0 grid-cols-1 gap-6 rounded-xl md:grid-cols-2"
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
                <ChatsList accountId={accountId} onSummary={onChats} />
                <BillingList accountId={accountId} onSummary={onInvoices} />
                <ProposalsList accountId={accountId} onSummary={onProposals} />
                <OrganizersList accountId={accountId} onSummary={onOrganizers} />
                <DocuSealWrapper accountId={accountId} onSummary={onDocuments} />
                {/* <DocuSealMultiSigner accountId={accountId} /> */}
                {/* <PendingApprovals
                  accountId={accountId}
                  adminUserId={adminUserId}
                /> */}
              </div>
            )}
          </motion.div>

          {/* RIGHT COLUMN: Recently completed (design). Quick Links, Balance
              and Contact Info were removed at the user's request (12-11). */}
          <motion.div
            variants={cardVariants}
            ref={quickLinksRef}
            className="min-w-0 rounded-xl lg:sticky lg:top-20"
          >
            <RecentlyCompleted accountId={accountId} />
          </motion.div>
        </motion.div>
      </div>
    </PageTransition>
  );
};

export default Home;
