import React, { useState, useEffect } from "react";
import { organizerAPI } from "../../services/api";
import { useAutoRefresh } from "../../hooks/useAutoRefresh";

import OrganizerDialog from "./OrganizerDialog";
import { ClipboardList, ChevronRight, Lock } from "lucide-react";
import { PageTransition } from "../../components/ui/motion";
import { PageHeader, EmptyState } from "../../components/page";
import { Badge } from "../../components/ui/badge";
import { Skeleton } from "../../components/ui/skeleton";
import logger from "../../lib/logger";
const Organizers = () => {
  const [accountId] = useState(sessionStorage.getItem("accountId"));
  const [isActiveTrue, setIsActiveTrue] = useState(true);
  const [organizersList, setOrganizersList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedOrganizer, setSelectedOrganizer] = useState(null);
  // silent (auto refresh): no skeleton, so the rows do not blink and
  // re-animate every 30 seconds.
  const fetchAccountOrganizer = async ({ silent = false } = {}) => {
    try {
      if (!silent) setIsLoading(true);
      const res = await organizerAPI.getActiveOrganizerByAccountId(
        accountId,
        true,
      );

      setOrganizersList(res.data.organizerAccountWise || []);
      logger.log("organizer list by accountid", res.data);
    } catch (error) {
      logger.error(error);
      // toast.error("Failed to fetch organizers");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAccountOrganizer();
  }, [isActiveTrue]);

  // Paused while an organizer is open. Its form re-fills from the organizer
  // object, so the list must not change under it while the client types.
  useAutoRefresh(() => fetchAccountOrganizer({ silent: true }), { enabled: Boolean(accountId) && !openDialog });

  const handleOpenDialog = (organizer) => {
    setSelectedOrganizer(organizer);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedOrganizer(null);

    fetchAccountOrganizer();
  };

  // New client design (pms-client-design Organizers): a grid of cards with
  // name, status, date and an action line. A card opens the same
  // OrganizerDialog as the old table row did.
  const statusVariant = {
    Pending: "warning",
    Completed: "success",
    "In Progress": "info",
  };

  const formatCreated = (value) =>
    new Date(value).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  return (
    <PageTransition className="w-full flex-1 min-h-screen bg-background">
      <div className="page-container py-6 sm:py-8 flex flex-col gap-6">
        <PageHeader
          title={
            <span className="flex flex-wrap items-center gap-2.5">
              Organizers
              {organizersList.length > 0 && (
                <span
                  aria-hidden="true"
                  className="inline-flex items-center rounded-full border bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground"
                >
                  {organizersList.length}
                </span>
              )}
            </span>
          }
          description="Review and complete your tax organizers."
        />

        {isLoading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {[1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-4 rounded-xl border bg-card p-6 shadow-card">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-4 w-28" />
              </div>
            ))}
          </div>
        ) : organizersList.length === 0 ? (
          <div className="rounded-xl border bg-card shadow-card">
            <EmptyState
              icon={ClipboardList}
              title="No organizers found"
              description="Your organizers will appear here once assigned."
            />
          </div>
        ) : (
          <div className="stagger grid grid-cols-1 gap-5 md:grid-cols-2">
            {organizersList.map((row) => {
              const sealed = row.issealed === true;
              return (
                <button
                  key={row._id}
                  type="button"
                  onClick={() => handleOpenDialog(row)}
                  className="group flex flex-col gap-3 rounded-xl border bg-card p-6 text-left shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <div className="flex w-full items-start justify-between gap-3">
                    <h2 className="min-w-0 break-words text-lg font-semibold leading-snug text-foreground">
                      {row.organizerName || "Untitled"}
                    </h2>
                    <Badge variant={statusVariant[row.status] || "neutral"} dot={row.status === "Completed"} className="shrink-0">
                      {row.status}
                    </Badge>
                  </div>

                  <p className="text-sm text-muted-foreground">
                    {formatCreated(row.createdAt)}
                  </p>

                  <span
                    className={`mt-auto flex items-center gap-1.5 pt-1 text-sm font-semibold ${
                      sealed ? "text-muted-foreground" : "text-primary"
                    }`}
                  >
                    {sealed ? (
                      <>
                        <Lock className="h-4 w-4" aria-hidden="true" />
                        Sealed
                      </>
                    ) : (
                      <>
                        Open organizer
                        <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <OrganizerDialog
        open={openDialog}
        handleClose={handleCloseDialog}
        organizer={selectedOrganizer}
      />
    </PageTransition>
  );
};

export default Organizers;
