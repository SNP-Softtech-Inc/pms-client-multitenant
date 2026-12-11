import React, { useEffect, useState } from "react";
// import Box from "@mui/material/Box";
// import Paper from "@mui/material/Paper";
// import { Stack, Typography } from "@mui/material";
// import SendIcon from "@mui/icons-material/Send";
import { useNavigate } from "react-router-dom";
// import { useTheme } from "@mui/material/styles";
import { chatAPI } from "../../services/api"; // ✅ use your API
import { useAutoRefresh } from "../../hooks/useAutoRefresh";
import { MessageSquare } from "lucide-react";
import { HomeSection, HomeRows, HomeRow, CountPill, HOME_TONES } from "../home/HomeSection";
import logger from "../../lib/logger";

// "Ana Patel" -> "AP" (avatar in the design's chat rows)
const initialsOf = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "?";

const ChatsList = ({ accountId, onSummary }) => {
  const [chats, setChats] = useState([]);
  // Shown (with "All done") once loaded, as in the design; hidden while loading or on error.
  const [loaded, setLoaded] = useState(false);
  // Home count cards (display only): report what is pending once loaded.
  useEffect(() => {
    if (loaded) onSummary?.({ count: chats.length, unread: chats.reduce((sum, c) => sum + (Number(c.unreadCount) || 0), 0) });
  }, [loaded, chats, onSummary]);
  // const theme = useTheme();
  const navigate = useNavigate();

  // Outside the effect so auto refresh can call it too.
  const fetchUnreadChats = async () => {
    try {
      const response = await chatAPI.getUnreadMessages(accountId, "Admin");
      setChats(response.data.chats || []);
      setLoaded(true);
    } catch (error) {
      logger.error("Error fetching unread chats:", error);
    }
  };

  useEffect(() => {
    if (accountId) {
      fetchUnreadChats();
    }
  }, [accountId]);

  useAutoRefresh(fetchUnreadChats, { enabled: Boolean(accountId) });

  const stripHtmlAndLimit = (html, wordLimit) => {
    if (!html) return "";
    const plainText = html.replace(/<[^>]+>/g, " ");
    const words = plainText.trim().split(/\s+/);
    if (words.length <= wordLimit) return plainText.trim();
    return words.slice(0, wordLimit).join(" ") + " ...";
  };

  const handleShowChat = async (chatId) => {
    try {
      // ✅ mark as read using API
      await chatAPI.markAllAsRead(chatId, accountId, "Admin");

      navigate(`/updatechat/${chatId}`);
    } catch (error) {
      logger.error("Error marking message as read:", error);
    }
  };

  return (
    <>
      {/* {chats.length > 0 && (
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
              Chats & Tasks ({chats.length})
            </Typography>
          </Stack>

          <Box mt={2}>
            {chats.map((chat) => {
              const mostRecentMessage =
                chat.messages?.[chat.messages.length - 1] || {};

              const sender = mostRecentMessage.sender || "Unknown Sender";
              const message = mostRecentMessage.message || "";

              return (
                <Stack key={chat.chatId} mb={1.5}>
                  <Paper
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      boxShadow: 1,
                      cursor: "pointer",
                      position: "relative",
                    }}
                    onClick={() => handleShowChat(chat.chatId)}
                  >
                    {chat.unreadCount > 1 && (
                      <Box
                        sx={{
                          position: "absolute",
                          top: 8,
                          right: 8,
                          backgroundColor: theme.palette.success.main,
                          color: "white",
                          borderRadius: "50%",
                          width: 20,
                          height: 20,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "0.7rem",
                        }}
                      >
                        {chat.unreadCount}
                      </Box>
                    )}

                    <Typography variant="subtitle2" fontWeight="bold">
                      {chat.chatSubject}
                    </Typography>

                    <Stack direction="row" spacing={1}>
                      <SendIcon
                        fontSize="small"
                        sx={{ color: theme.palette.success.main }}
                      />
                      <Typography variant="body2" color="text.secondary">
                        {sender} : {stripHtmlAndLimit(message, 15)}
                      </Typography>
                    </Stack>
                  </Paper>
                </Stack>
              );
            })}
          </Box>
        </Box>
      )} */}
      {/* New client design: one card per category (components/home/HomeSection) */}
      {(loaded || chats.length > 0) && (
        <HomeSection
          id="chats"
          icon={MessageSquare}
          tone={HOME_TONES.chats}
          title="Chats"
          subtitle={chats.length ? `${chats.length} waiting on you` : "All done"}
          viewAllTo="/chatstasks"
          className="basis-full md:col-span-2"
          empty={chats.length === 0 && "No unread messages or open chat tasks."}
        >
          <HomeRows>
            {chats.map((chat) => {
              const mostRecentMessage = chat.messages[chat.messages.length - 1];
              const sender = mostRecentMessage.sender || "Unknown Sender";
              const message = mostRecentMessage.message || "";
              return (
                <HomeRow
                  key={chat.chatId}
                  onClick={() => handleShowChat(chat.chatId)}
                  leading={
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary"
                      aria-hidden="true"
                    >
                      {initialsOf(sender)}
                    </span>
                  }
                  title={chat.chatSubject}
                  badge={
                    chat.unreadCount > 1 && (
                      <CountPill title={`${chat.unreadCount} unread`}>{chat.unreadCount}</CountPill>
                    )
                  }
                  quote={`${sender}: ${stripHtmlAndLimit(message, 15)}`}
                  action="Reply"
                  primary
                />
              );
            })}
          </HomeRows>
        </HomeSection>
      )}
    </>
  );
};

export default ChatsList;