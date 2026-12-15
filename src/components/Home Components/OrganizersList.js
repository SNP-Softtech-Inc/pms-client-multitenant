import React, { useState, useEffect } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import { Stack, Typography } from "@mui/material";
import OrganizerDialog from "../../pages/Organizers/OrganizerDialog";
import { ClipboardList } from "lucide-react";
import { HomeSection, HomeRows, HomeRow, HOME_TONES } from "../home/HomeSection";

import { organizerAPI } from "../../services/api"; // ✅ import API
import { useAutoRefresh } from "../../hooks/useAutoRefresh";
import logger from "../../lib/logger";

// "Sent Nov 28" under a row title, when the item has a date.
const sentOn = (v) => {
  const d = v ? new Date(v) : null;
  return d && !isNaN(d) ? `Sent ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : null;
};

const OrganizersList = ({ accountId, onSummary }) => {
  const [organizers, setOrganizers] = useState([]);
  // Shown (with "All done") once loaded, as in the design; hidden while loading or on error.
  const [loaded, setLoaded] = useState(false);
  // Home count cards (display only): report what is pending once loaded.
  useEffect(() => {
    if (loaded) onSummary?.({ count: organizers.length });
  }, [loaded, organizers, onSummary]);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedOrganizer, setSelectedOrganizer] = useState(null);

  // ✅ FETCH using api.js
  const fetchOrganizers = async () => {
    try {
      const res = await organizerAPI.getPendingOrganizersByAccountId(accountId);
      logger.log("oragnizer pending list", res);
      setOrganizers(res.data?.pendingOrganizers || []);
      setLoaded(true);
    } catch (error) {
      logger.error("Error fetching organizers:", error);
    }
  };

  useEffect(() => {
    if (accountId) {
      fetchOrganizers();
    }
  }, [accountId]);

  // Paused while an organizer is open: the client may be filling it in.
  useAutoRefresh(fetchOrganizers, { enabled: Boolean(accountId) && !openDialog });

  const handleOpenDialog = (organizer) => {
    setSelectedOrganizer(organizer);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedOrganizer(null);
    fetchOrganizers(); // refresh after update
  };

  return (
    <>
      {/* {organizers.length > 0 && (
        <Box>
          <Stack
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexDirection: "row",
            }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              Organizers ({organizers.length})
            </Typography>
          </Stack>

          <Box mt={2}>
            {organizers.map((organizer, index) => (
              <Stack key={index} mb={1.5}>
                <Paper
                  onClick={() => handleOpenDialog(organizer)}
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    boxShadow: 1,
                    cursor: "pointer",
                    transition: "0.3s",
                    "&:hover .completesign-link": {
                      opacity: 1,
                      visibility: "visible",
                    },
                  }}
                >
                  <Typography variant="subtitle2">
                    Complete Organizer
                  </Typography>

                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      {organizer.organizerName}
                    </Typography>

                    <Typography
                      className="completesign-link"
                      color="primary"
                      variant="subtitle2"
                      sx={{
                        opacity: 0,
                        visibility: "hidden",
                        transition: "0.3s",
                      }}
                    >
                      Complete
                    </Typography>
                  </Box>
                </Paper>
              </Stack>
            ))}
          </Box>
        </Box>
      )} */}
      {/* New client design: one card per category (components/home/HomeSection) */}
      {(loaded || organizers.length > 0) && (
        <HomeSection
          id="organizers"
          icon={ClipboardList}
          tone={HOME_TONES.organizers}
          title="Organizers"
          subtitle={organizers.length ? `${organizers.length} to finish` : "All done"}
          viewAllTo="/organizers"
          empty={organizers.length === 0 && "No organizers to fill in."}
        >
          <HomeRows>
            {organizers.map((organizer, index) => (
              <HomeRow
                key={index}
                onClick={() => handleOpenDialog(organizer)}
                title={organizer.organizerName}
                meta={sentOn(organizer.createdAt) || "Complete Organizer"}
                action="Complete"
              />
            ))}
          </HomeRows>
        </HomeSection>
      )}
      <OrganizerDialog
        open={openDialog}
        handleClose={handleCloseDialog}
        organizer={selectedOrganizer}
      />
    </>
  );
};

export default OrganizersList;
