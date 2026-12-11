

import React, { useState, useEffect } from "react";
import {
  Box,
  Paper,
  Stack,
  Typography,

} from "@mui/material";
import { FileSignature } from "lucide-react";
import { HomeSection, HomeRows, HomeRow, HOME_TONES } from "../home/HomeSection";

import DescriptionIcon from "@mui/icons-material/Description";
import axios from "axios";
import ProposalPreviewDialog from "../../pages/Proposals/ProposalPreviewDialog"; 
import { proposalAPI } from "../../services/api"; // adjust path
import { useAutoRefresh } from "../../hooks/useAutoRefresh";
import logger from "../../lib/logger";
// "Sent Nov 28" under a row title, when the item has a date.
const sentOn = (v) => {
  const d = v ? new Date(v) : null;
  return d && !isNaN(d) ? `Sent ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : null;
};

const ProposalsList = ({ accountId, onSummary }) => {
  const PROPOSAL_API = process.env.REACT_APP_PROPOSAL_URL
  const [proposals, setProposals] = useState([]);
  // Shown (with "All done") once loaded, as in the design; hidden while loading or on error.
  const [loaded, setLoaded] = useState(false);
  // Home count cards (display only): report what is pending once loaded.
  useEffect(() => {
    if (loaded) onSummary?.({ count: proposals.length });
  }, [loaded, proposals, onSummary]);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState(null);
logger.log("vhjs", accountId)
 const fetchProposalsAllData = async () => {
  try {
    const res = await proposalAPI.getPendingAccountProposalsByAccountId(accountId);

    setProposals(res.data.proposallist || []);
    setLoaded(true);
    logger.log("pending proposals",res.data)
  } catch (error) {
    logger.error("Error fetching proposals:", error);
  }
};
logger.log("acc proposals", proposals)
  // useEffect(() => {
  //   fetchProposalsAllData();
  // }, []);
useEffect(() => {
  if (accountId) {
    fetchProposalsAllData();
  }
}, [accountId]);

// Paused while a proposal is open: the client may be signing it.
useAutoRefresh(fetchProposalsAllData, { enabled: Boolean(accountId) && !openDialog });
  const handleOpenDialog = (proposal) => {
    setSelectedProposal(proposal);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedProposal(null);
    fetchProposalsAllData();
  };

  return (
    <>
      {/* {proposals.length > 0 && (
        <Box>
          <Stack
            sx={{
              p: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexDirection: "row",
            }}
          >
            <Typography
              component="h2"
              variant="subtitle2"
              gutterBottom
              sx={{ fontWeight: "600" }}
            >
              Proposals & ELs ({proposals.length})
            </Typography>
          </Stack>
          <Box mt={2}>
            {proposals.map((proposal, index) => (
              <Stack key={index} mb={1.5}>
                <Paper
                  onClick={() => handleOpenDialog(proposal)}
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    boxShadow: 1,
                    transition: "all 0.3s",
                    cursor: "pointer",
                    "&:hover .reviewsign-link": {
                      opacity: 1,
                      visibility: "visible",
                      textDecoration: "none",
                      cursor: "pointer",
                    },
                  }}
                >
                  <Typography component="h2" variant="subtitle2" gutterBottom>
                    Review and sign
                  </Typography>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Box display="flex" alignItems="center" gap={1}>
                      <DescriptionIcon
                        fontSize="small"
                        sx={{ color: "#f0c000" }}
                      />
                      <Typography
                        variant="body2"
                        sx={{ color: "text.secondary", cursor: "pointer" }}
                      >
                        {proposal.general.proposalName}
                      </Typography>
                    </Box>
                    <Typography
                      className="reviewsign-link"
                      color="primary"
                      variant="subtitle2"
                      component="p"
                      fontWeight="600"
                      sx={{
                        fontSize: 14,
                        opacity: 0,
                        visibility: "hidden",
                        transition: "all 0.3s",
                        textDecoration: "none",
                        cursor: "pointer",
                      }}
                    >
                      Sign
                    </Typography>
                  </Box>
                </Paper>
              </Stack>
            ))}
          </Box>
        </Box>
      )} */}
      {/* New client design: one card per category (components/home/HomeSection) */}
      {(loaded || proposals.length > 0) && (
        <HomeSection
          id="proposals"
          icon={FileSignature}
          tone={HOME_TONES.proposals}
          title="Proposals & ELs"
          subtitle={proposals.length ? `${proposals.length} to sign` : "All done"}
          viewAllTo="/proposalsels"
          empty={proposals.length === 0 && "Nothing waiting for your signature."}
        >
          <HomeRows>
            {proposals.map((proposal, index) => (
              <HomeRow
                key={index}
                onClick={() => handleOpenDialog(proposal)}
                title={proposal.general?.proposalName}
                meta={sentOn(proposal.createdAt) || "Review and Sign"}
                action="Review & sign"
                primary
              />
            ))}
          </HomeRows>
        </HomeSection>
      )}
      {/* Fullscreen Dialog */}

      {/* <ProposalDialog
  open={openDialog}
  handleClose={handleCloseDialog}
  proposal={selectedProposal}
/> */}
 <ProposalPreviewDialog
    open={openDialog}
    handleClose={handleCloseDialog}
    proposal={selectedProposal}
  />
    </>
  );
};

export default ProposalsList;
