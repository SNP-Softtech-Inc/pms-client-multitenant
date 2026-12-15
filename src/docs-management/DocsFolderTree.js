import React, { useState, useEffect, useMemo } from "react";
import {
  CheckCircle2,
  ChevronDown,
  Download,
  EllipsisVertical,
  ExternalLink,
  FolderInput,
  FolderOpen,
  FolderPlus,
  FolderUp,
  Info,
  Lock,
  Mail,
  MailOpen,
  Maximize2,
  Minimize2,
  PencilLine,
  RefreshCw,
  Trash2,
  TriangleAlert,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useNavigate, useHref, useSearchParams } from "react-router-dom";
import { useAutoRefresh } from "../hooks/useAutoRefresh";
import {
  isPlainLeftClick,
  ancestorPaths,
  withQuery,
  opensDirectly,
} from "../lib/recordLinks";
import { previewUrl } from "../lib/filePreview";
import { keepIfSame, QUICK_INTERVAL_MS } from "../lib/autoRefresh";
import {
  childrenAt,
  itemAtPath,
  folderChain,
  isFirmFolder,
  isInsideFirm,
  isSelectable,
  itemsLabel,
  sortItems,
  waitingForClient,
} from "../lib/docsTree";
import FileUploadDrawer from "./drawers/FileUploadDrawer";
import CreteFolderDrawer from "./drawers/CreteFolderDrawer";
import FolderUploadDrawer from "./drawers/FolderUploadDrawer";
import RenameDrawer from "./drawers/RenameDrawer";
import MoveDrawer from "./drawers/MoveDrawer";
import { DocusealForm } from "@docuseal/react";
import {
  accountsAPI,
  accountDocsAPI,
  invoiceAPI,
  esignAPI,
} from "../services/api";
import PayInvoice from "../pages/Billing/PayInvoice";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Skeleton } from "../components/ui/skeleton";
import logger from "../lib/logger";
import { cn } from "../lib/utils";
import { FileTypeIcon, chipClass } from "./docStyles";
import { PageHeader, EmptyState } from "../components/page";
import {
  ConfirmTrashDialog,
  FolderBreadcrumbs,
  FolderGlyph,
  FolderSidebarTree,
  LayoutToggle,
  WaitingPanel,
} from "./DocumentsExplorer";

// v1.45.0: the page is one component again. It used to define an inner
// FolderTreeView component on every render, so any state change up here (a
// toast, setError) made React see a new component and remount it - closing
// the open folder and dropping the selection.
const DocsFolderTree = () => {
  const [accountId] = useState(sessionStorage.getItem("accountId"));
  // Set when the tree could not be loaded. Shown only while there is no tree.
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  logger.log("folder structure of account is", accountId);
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
  const [selectedInvoiceFile, setSelectedInvoiceFile] = useState(null);
  // Whether the payment form is showing inside the locked-document dialog.
  const [payingInline, setPayingInline] = useState(false);

  const [expandedFolders, setExpandedFolders] = useState({});
  // A row's ⋮ menu is open (pauses the auto refresh).
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedFolderForMenu, setSelectedFolderForMenu] = useState(null);
  const [newFolderDrawerOpen, setNewFolderDrawerOpen] = useState(null);
  const [folderUploaDrawerOpen, setFolderUploaDrawerOpen] = useState(null);
  const [renameDrawer, SetRenameDrawer] = useState(null);
  const [fileUploadDrawerOpen, setFileUploadDrawerOpen] = useState(null);
  const [moveDrawerOpen, setMoveDrawerOpen] = useState(null);
  const [folderTree, setFolderTree] = useState([]);
  // The folder shown on the right (its path; null = the top level), the
  // list/grid choice, and the folder tree's open state on phones.
  const [currentPath, setCurrentPath] = useState(null);
  const [layout, setLayout] = useState("list");
  const [treeOpen, setTreeOpen] = useState(false);
  // "Move to Trash?" waiting for an answer: { items, bulk }.
  const [trashConfirm, setTrashConfirm] = useState(null);
  const [trashBusy, setTrashBusy] = useState(false);

  // PMS-109: folders and files are real links, so the browser offers
  // "Open link in new tab / window". A folder link is this page with
  // ?folder=<path>; the page then opens that folder, and the folder tree
  // shows every folder above it, once the tree has loaded.
  const documentsHref = useHref("/document");
  const [searchParams] = useSearchParams();
  const linkedFolder = searchParams.get("folder");
  const folderLinkApplied = React.useRef(false);
  useEffect(() => {
    if (!linkedFolder || folderLinkApplied.current || !folderTree.length) return;
    folderLinkApplied.current = true;
    setExpandedFolders((prev) => {
      const next = { ...prev };
      ancestorPaths(linkedFolder).forEach((p) => {
        next[p] = true;
      });
      return next;
    });
    setCurrentPath(linkedFolder);
  }, [linkedFolder, folderTree]);

  const [openViewer, setOpenViewer] = useState(false);
  // Full-screen toggle for the document preview. Resets on close so the
  // next document opens at the normal size.
  const [viewerMaximized, setViewerMaximized] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [adminUserId, setAdminUserId] = useState("");
  const [accountName, setAccountName] = useState("");

  const [selectedItems, setSelectedItems] = useState(new Set());
  const [bulkMoveDrawerOpen, setBulkMoveDrawerOpen] = useState(false);
  const [bulkOperationLoading, setBulkOperationLoading] = useState(false);

  const handleTrashClick = () => {
    navigate(`/trashDocs`);
  };

  const handleSelectItem = (path) => {
    setSelectedItems((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(path)) {
        newSet.delete(path);
      } else {
        newSet.add(path);
      }
      return newSet;
    });
  };

  // Select all = everything in the open folder the client may change.
  // It used to tick every item in the whole tree, sealed and firm ones too.
  const handleSelectAll = () => {
    setSelectedItems(allSelected ? new Set() : new Set(selectableHere));
  };

  const fetchAccountDetails = async () => {
    try {
      const res = await accountsAPI.getAccountById(accountId);
      setAccountName(res.data.accountName);
      setAdminUserId(res.data.adminUserId.emailSyncEmail);
    } catch (error) {
      logger.error("Error fetching account details:", error);
    }
  };

  useEffect(() => {
    fetchAccountDetails();
  }, [accountId]);

  const fetchFolderTree = async (accountId) => {
    try {
      const res = await accountDocsAPI.clientListFoldersAndFiles(accountId);
      if (res.data?.contents) {
        setFolderTree(res.data.contents);
        setError("");
      } else {
        setError("Failed to fetch folder tree: Invalid response structure");
      }
    } catch (err) {
      logger.error("Error fetching folder tree:", err);
      setError(
        "Error fetching folder tree: " + (err.message || "Unknown error"),
      );
    } finally {
      setLoaded(true);
    }
  };

  useEffect(() => {
    if (accountId) {
      fetchFolderTree(accountId);
    } else {
      setLoaded(true);
    }
  }, [accountId]);

  const toggleReadStatus = (item) => {
    const newValue = !(item.meta?.readStatus || false);
    updateStatus(item, "readStatus", newValue);
  };

  // const SIGN_STATUSES = [
  //   "sendForSignature",
  //   "pendingSignature",
  //   "signatureCompleted",
  // ];

      const SIGN_STATUSES = [
    "sendForSignature",
    "pendingSignature",
    "partiallySigned",
    "signatureCompleted",
  ];
  const APPROVAL_STATUSES = [
    "sendForApproval",
    "pendingApproval",
    "canceledApproval",
    "approvalCompleted",
  ];

  const updateStatus = async (
    item,
    statusType,
    newValue,
    action,
    reason = "",
  ) => {
    try {
      if (!item?.path) return toast.error("Invalid item selected");
      const body = {
        targetPath: item.path,
        status: {
          [statusType]: newValue,
          ...(action === "cancel" && reason ? { cancelReason: reason } : {}),
        },
        accountId,
        accountName,
      };
      const res = await accountDocsAPI.updateStatus(body);
      // ✅ Axios response
      const data = res.data;

      toast.success(data?.message || "Status updated successfully");
      fetchFolderTree(accountId);
    } catch (err) {
      logger.error("Error updating status:", err);
      toast.error("Error updating status");
    }
  };

  const toggleReadOnly = async (item) => {
    try {
      const newStatus = !item.meta.readOnly;
      const body =
        item.type === "folder"
          ? { folderPath: item.path, readOnly: newStatus }
          : { filePath: item.path, readOnly: newStatus };
      const apiCall =
        item.type === "folder"
          ? accountDocsAPI.setFolderReadOnly
          : accountDocsAPI.setFileReadOnly;
      const res = await apiCall(body);
      const data = res.data;
      if (res.status === 200 || res.status === 201) {
        fetchFolderTree(accountId);
        if (item.type === "folder" && newStatus) {
          setExpandedFolders((prev) => {
            const updated = { ...prev };
            delete updated[item.path];
            return updated;
          });
        }
        toast.success(data.message || "Updated successfully");
      } else {
        toast.error(data.message || "Something went wrong");
      }
    } catch (err) {
      logger.error(err);
      toast.error("Failed to update read-only status");
    }
  };

  const handleBulkTrash = async () => {
    if (selectedItems.size === 0) {
      toast.warning("Please select items to move to trash");
      return;
    }
    // Asked first in the "Move to Trash?" dialog (confirmTrashNow).
    setBulkOperationLoading(true);
    try {
      const paths = Array.from(selectedItems);
      const res = await accountDocsAPI.bulkTrashItems({
        targetPaths: paths,
        trashedBy: "Client",
        accountId: accountId,
        accountName: accountName,
      });
      const data = res.data;
      logger.log("Bulk trash response:", data);
      if (data.success) {
        // The endpoint answers success:true whenever it ran at all, so the
        // two arrays are the only honest signal. Report each one on its own
        // terms instead of always claiming a success.
        const trashed = data.trashedItems?.length ?? 0;
        const failed = data.failedItems ?? [];

        if (trashed > 0) {
          toast.success(`${trashed} item(s) moved to trash`);
        }

        if (failed.length > 0) {
          // Show the server's reason - "Not found", a missing .meta.json -
          // rather than a bare count no one can act on.
          const reason = failed[0]?.error ? ` (${failed[0].error})` : "";
          const message = `${failed.length} item(s) could not be moved to trash${reason}`;
          if (trashed > 0) toast.warning(message);
          else toast.error(message);
          logger.log("Failed trash items:", failed);
        }

        // Keep the failures selected so they can be retried; drop the rest.
        const failedPaths = new Set(failed.map((f) => f.path));
        setSelectedItems(
          new Set([...selectedItems].filter((path) => failedPaths.has(path))),
        );
        fetchFolderTree(accountId);
      } else {
        toast.error(data.message || "Failed to trash items");
      }
    } catch (err) {
      logger.error("Bulk trash error:", err);
      toast.error("Error moving items to trash: " + err.message);
    } finally {
      setBulkOperationLoading(false);
    }
  };




  const handleBulkDownload = async () => {
    if (selectedItems.size === 0) {
      toast.warning("Please select items to download");
      return;
    }
  
    setBulkOperationLoading(true);
  
    try {
      const paths = Array.from(selectedItems);
  
      // Find item by path from folder tree
      const findItemByPath = (items, targetPath) => {
        for (const item of items) {
          if (item.path === targetPath) {
            return item;
          }
  
          if (item.children?.length) {
            const found = findItemByPath(item.children, targetPath);
  
            if (found) {
              return found;
            }
          }
        }
  
        return null;
      };
  
      // =====================================================
      // SINGLE ITEM
      // =====================================================
      if (paths.length === 1) {
        const selectedPath = paths[0];
        const selectedItem = findItemByPath(folderTree, selectedPath);
  
        // Single FILE -> direct download
        if (selectedItem && selectedItem.type !== "folder") {
          const res = await accountDocsAPI.downloadItems({
            paths: [selectedPath],
            accountId,
            accountName,
          });
  
          const blob = res.data;
  
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement("a");
  
          a.href = url;
          a.download =
            selectedItem.name || selectedPath.split("/").pop();
  
          document.body.appendChild(a);
          a.click();
          a.remove();
  
          window.URL.revokeObjectURL(url);
  
          toast.success("Download started");
          return;
        }
      }
  
      // =====================================================
      // MULTIPLE ITEMS OR FOLDER -> ZIP
      // =====================================================
      const res = await accountDocsAPI.downloadItems({
        paths,
        accountId,
        accountName,
      });
  
      const blob = res.data;
  
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
  
      a.href = url;
      a.download = `selected_items_${Date.now()}.zip`;
  
      document.body.appendChild(a);
      a.click();
      a.remove();
  
      window.URL.revokeObjectURL(url);
  
      toast.success("Download started");
    } catch (err) {
      logger.error("Bulk download error:", err);
      toast.error("Failed to download items");
    } finally {
      setBulkOperationLoading(false);
    }
  };
  const trashItem = async (item) => {
    if (!item?.path) return toast.error("Invalid path");
    // Asked first in the "Move to Trash?" dialog (confirmTrashNow).
    try {
      const res = await accountDocsAPI.trashItem({
        targetPath: item.path,
        trashedBy: "Client",
        accountId: accountId,
        accountName: accountName,
      });
      const data = res.data;
      if (data.success) {
        toast.success(data.message || "Moved to trash");
        setTimeout(() => {
          fetchFolderTree(accountId);
        }, 500);
      } else {
        toast.error(data.message || "Failed to move to trash");
      }
    } catch (err) {
      logger.error("Error trashing item:", err);
      toast.error(
        err?.response?.data?.message || "Error moving item to trash",
      );
    }
  };

  // The "Move to Trash?" dialog's answer: one item from its menu, or the
  // selection from the bulk bar.
  const confirmTrashNow = async () => {
    if (!trashConfirm) return;
    setTrashBusy(true);
    try {
      if (trashConfirm.bulk) await handleBulkTrash();
      else await trashItem(trashConfirm.items[0]);
    } finally {
      setTrashBusy(false);
      setTrashConfirm(null);
    }
  };

  const handleDownloadFile = async (item) => {
    logger.log("Downloading file:", item);
    try {
      const res = await accountDocsAPI.downloadItems({
        paths: item.path,
        accountId,
        accountName,
      });
      const blob = res.data;
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = item.name || "download";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      logger.error("Download error:", err);
    }
  };

  const targetEmail = sessionStorage.getItem("email");
  const [selectedSlug, setSelectedSlug] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const openSignatureDialog = (slug) => {
    setSelectedSlug(slug);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedSlug(null);
  };

  const fetchInvoicesByIds = async (ids = []) => {
    try {
      if (!ids.length) return [];
      const fetchPromises = ids.map((id) =>
        invoiceAPI.getInvoiceListById(id),
      );
      const results = await Promise.all(fetchPromises);
      logger.log("Fetched invoice results:", results);
      const invoices = results
        .map((res) => res.data)
        .filter((result) => result?.invoice)
        .map((result) => {
          const inv = result.invoice;
          const lineItems = (inv.lineItems || []).map((item) => ({
            productName: item.productorService || "",
            description: item.description || "",
            rate: String(item.rate || "0.00"),
            qty: String(item.quantity || "1"),
            amount: String(item.amount || "0.00"),
            tax: item.tax || false,
            isDiscount: item.isDiscount || false,
          }));
          return {
            _id: inv._id,
            invoicenumber: inv.invoicenumber,
            invoicedate: inv.invoicedate,
            account: inv.account
              ? { value: inv.account._id, label: inv.account.accountName }
              : null,
            invoicetemplate: inv.invoicetemplate
              ? {
                  value: inv.invoicetemplate._id,
                  label: inv.invoicetemplate.templatename,
                }
              : null,
            // paymentMethod: {
            //   value: inv.paymentMethod,
            //   label: inv.paymentMethod,
            // },
            paymentMethod: inv.paymentMethod,
            teammember: inv.teammember
              ? { value: inv.teammember._id, label: inv.teammember.username }
              : null,
            description: inv.description,
            emailToClient: inv.emailinvoicetoclient,
            scheduledInvoice: inv.scheduleinvoice,
            payInvoiceWithCredits: inv.payInvoicewithcredits,
            isEmailInvoice: inv.emailinvoicetoclient,
            reminders: inv.reminders,
            lineItems,
            summary: inv.summary || {},
            balanceDueAmount: inv.balanceDueAmount,
          };
        });
      return invoices;
    } catch (error) {
      logger.error("Error fetching invoices:", error);
      return [];
    }
  };

  const navigate = useNavigate();

  // Paying used to navigate to /payinvoice and, on success, land on the
  // invoice list - leaving the client to find their way back to the
  // document they were trying to open. The form is now shown in this
  // dialog and the document opens as soon as payment succeeds.
  const handlePayInvoice = () => {
    if (!selectedInvoiceFile?.meta?.invoices?.length) return;
    setPayingInline(true);
  };

  const handlePaidInline = async () => {
    // Hold on to the file before the dialog state is cleared - the whole
    // point of paying here is to land on the document that was locked.
    const paidFile = selectedInvoiceFile;

    setPayingInline(false);
    setInvoiceDialogOpen(false);
    setSelectedInvoiceFile(null);

    // Open it straight away, ahead of the refresh below. Waiting until
    // after the await puts a popup blocker between the client and the
    // document they just paid for.
    if (paidFile?.path && paidFile?.name) {
      openDocument(paidFile.path, paidFile.name);
    }

    // Refresh so the lock that was just paid off is gone from the tree
    // when the client comes back to Documents.
    try {
      await fetchFolderTree(accountId);
    } catch (err) {
      logger.error("Failed to refresh documents after payment:", err);
    }
  };

  const handleFileClick = async (fullPath, fileName, meta = {}) => {
    // console.log("file clicked", fullPath, fileName, meta);
    try {
      const hasNewTag = meta.newTags?.some(
        (tag) => tag.isSystemTag && tag.tagName === "New",
      );
      // A document with nothing to do first opens straight away, inside the
      // click. It used to wait for the "New" tag removal and the view audit
      // first, and a tab opened after an await can be stopped by the popup
      // blocker. The audit and the tag removal now follow the open.
      if (opensDirectly(meta)) {
        openDocument(fullPath, fileName);
        accountDocsAPI
          .viewDocument({ filePath: fullPath, accountId, accountName })
          .catch((err) => logger.error("Error recording the view:", err));
        if (hasNewTag) {
          await accountDocsAPI.removeNewTag({ filePath: fullPath });
          await fetchFolderTree(accountId);
        }
        return;
      }
      if (hasNewTag) {
        await accountDocsAPI.removeNewTag({ filePath: fullPath });
        await fetchFolderTree(accountId);
      }
      if (meta.invoiceLock?.length) {
        const invoices = await fetchInvoicesByIds(meta.invoiceLock);
        if (!invoices.length) {
          toast.error("Failed to fetch invoice details.");
          return;
        }
        setSelectedInvoiceFile({
          path: fullPath,
          name: fileName,
          meta: {
            ...meta,
            invoices,
          },
        });
        setInvoiceDialogOpen(true);
        return;
      }
      if (meta.authStatus === "pendingApproval" && meta.approvalId) {
        fetApprovalDetails(meta.approvalId);
        return;
      }
      // if (meta.esignRequestId && meta.signStatus === "pendingSignature") {
      //   try {
      //     const response = await esignAPI.getSignatureById(
      //       meta.esignRequestId,
      //     );

      //     const result = response.data;
      //     // console.log("Signature details:", result);

      //     const submission = result;

      //     if (
      //       !submission.submitters ||
      //       !Array.isArray(submission.submitters)
      //     ) {
      //       console.error("No submitters array found in response");
      //       alert("Error loading signature request: Invalid data structure");
      //       return;
      //     }

      //     const matchingSubmitters = submission.submitters
      //       .map((s) => ({
      //         slug: s.slug,
      //         email: s.email,
      //         submissionId: s.submission_id,
      //         templateName: s.name,
      //         createdAt: submission.createdAt,
      //         fileUrl: submission.fileUrl,
      //         externalId: submission.externalId,
      //         submissionData: submission,
      //         status: s.status,
      //         completed_at: s.completed_at,
      //         role: s.role,
      //         allCompleted: submission.submitters.every(
      //           (submitter) =>
      //             submitter.status === "completed" ||
      //             submitter.completed_at !== null,
      //         ),
      //       }))
      //       .filter((s) => s.email === targetEmail && !s.completed_at);

      //     console.log("Matching Submitters:", matchingSubmitters);

      //     if (matchingSubmitters.length > 0) {
      //       const firstSlug = matchingSubmitters[0].slug;
      //       // console.log("Opening signature dialog with slug:", firstSlug);
      //       openSignatureDialog(firstSlug);
      //     } else {
      //       const userSubmitters = submission.submitters.filter(
      //         (s) => s.email === targetEmail,
      //       );

      //       if (userSubmitters.length > 0) {
      //         const completedSubmitter = userSubmitters[0];

      //         if (completedSubmitter.completed_at) {
      //           alert("You have already signed this document.");

      //           setTimeout(() => {
      //             openDocument(fullPath, fileName);
      //           }, 500);
      //         } else {
      //           alert(
      //             "You are not authorized to sign this document at this time.",
      //           );
      //         }
      //       } else {
      //         alert("You are not listed as a signer for this document.");
      //       }
      //     }
      //   } catch (error) {
      //     console.error("Error fetching signature details:", error);
      //     alert("Error loading signature request.");
      //   }

      //   return;
      // }
      const SIGNABLE_STATUSES = ["pendingSignature", "partiallySigned"];
      if (meta.esignRequestId && SIGNABLE_STATUSES.includes(meta.signStatus)) {
        const currentEmail = (targetEmail || "").trim().toLowerCase();
        const pendingNames = (meta.signers || [])
          .filter((s) => !s.signed)
          .map((s) => (s.name || s.email || "").replace(/\s+/g, " ").trim());

        if (!currentEmail) {
          toast.error("Your session email is missing. Please log in again.");
          return;
        }

        try {
          const response = await esignAPI.getSignatureById(
            meta.esignRequestId,
          );
          const submission = response.data;
          logger.log("Esign submission:", submission);

          if (!Array.isArray(submission?.submitters)) {
            toast.error("Error loading signature request: Invalid data structure");
            return;
          }

          const mySubmitter = submission.submitters.find(
            (s) => (s.email || "").trim().toLowerCase() === currentEmail,
          );

          // Not a signer on this document
          if (!mySubmitter) {
            toast.info(
              pendingNames.length
                ? "You are not a signer on this document."
                : "You are not listed as a signer for this document.",
              pendingNames.length
                ? { description: `Waiting for: ${pendingNames.join(", ")}` }
                : undefined,
            );
            return;
          }

          // Logged-in signer has NOT signed yet -> open their form
          if (!mySubmitter.completed_at && mySubmitter.status !== "completed") {
            if (!mySubmitter.slug) {
              toast.error("Signing link not found for your signer record.");
              return;
            }
            openSignatureDialog(mySubmitter.slug);
            return;
          }

          // Logged-in signer already signed -> show who is pending, open doc
          const othersPending = pendingNames.filter(
            (n) =>
              n.toLowerCase() !==
              (mySubmitter.name || "").replace(/\s+/g, " ").trim().toLowerCase(),
          );
          toast.info(
            "You have already signed this document.",
            othersPending.length
              ? { description: `Waiting for: ${othersPending.join(", ")}` }
              : undefined,
          );
          setTimeout(() => openDocument(fullPath, fileName), 300);
        } catch (error) {
          logger.error("Error fetching signature details:", error);
          toast.error("Error loading signature request.");
        }
        return;
      }
      // A sealed document is still readable. The seal exists to stop the
      // client changing or removing it - renaming, moving, deleting and
      // uploading into it all remain blocked below and in the row menu.
      // Refusing to open it as well left the client unable to read their
      // own documents, which the seal was never meant to do.
      // (Opening is handled at the top, by opensDirectly.)
    } catch (error) {
      logger.error("Error opening/downloading file:", error);
    }
  };

  const openDocument = (fullPath, fileName) => {
    try {
      const fileUrl = `${process.env.REACT_APP_FOLDER_MANAGEMENT}/uploads/accounts/${fullPath}`;
      // console.log("Opening document:", fileUrl);
      const fileExt = fileName.split(".").pop().toLowerCase();
      const viewableExtensions = ["pdf", "jpg", "jpeg", "png", "gif", "txt"];

      const downloadInstead = () => {
        const link = document.createElement("a");
        link.href = fileUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      };

      // PMS-109: Excel and Word open in Microsoft's Office viewer rather
      // than downloading; previewUrl is null for files no tab can show.
      const tabUrl = previewUrl(fileUrl, fileName);
      if (tabUrl && !viewableExtensions.includes(fileExt)) {
        const officeWindow = window.open(tabUrl, "_blank");
        if (officeWindow) {
          try {
            officeWindow.opener = null;
          } catch {
            // Cross-origin tabs will not allow this; nothing to do.
          }
        } else {
          downloadInstead();
        }
      } else if (viewableExtensions.includes(fileExt)) {
        // A tab opened outside a click - after a payment completes, say -
        // can be refused by the popup blocker, and silently doing nothing
        // is what made the document appear not to open at all. So the
        // return value has to be checked.
        //
        // But passing "noopener" in the features string makes window.open
        // return null BY SPEC, even on success. The null check below then
        // fired on every single open, so the document opened in a new tab
        // and a save dialog appeared at the same time. The opener is
        // severed directly instead, which keeps the same protection
        // without costing us the ability to detect a blocked popup.
        const viewerWindow = window.open(fileUrl, "_blank");

        if (viewerWindow) {
          try {
            viewerWindow.opener = null;
          } catch {
            // Cross-origin tabs will not allow this; nothing to do.
          }
        } else {
          downloadInstead();
        }
      } else {
        downloadInstead();
      }
    } catch (error) {
      logger.error("Error opening document:", error);
      toast.error("Error opening document. Please try again.");
    }
  };

  const fetApprovalDetails = async (id) => {
    try {
      const res = await accountDocsAPI.getApprovalById(id);
      const data = res.data;
      // console.log("Approval Data:", data);
      setSelectedDoc(data.approval);
      setOpenViewer(true);
      return data;
    } catch (error) {
      logger.error("Error fetching approval:", error);
      return null;
    }
  };

  const handleApprovalAction = async (id, action, reason = "") => {
    try {
      // console.log("Sending approval request:", {
      //   id,
      //   action,
      //   description: reason,
      //   accountId,
      //   adminUserId,
      //   accountName,
      // });
      const res = await accountDocsAPI.updateApprovalStatus(id, {
        action,
        description: reason,
        accountId,
        adminUserId,
        accountName,
      });
      // console.log("✅ Approval response:", res.data);
      let originalPath = "";
      if (selectedDoc?.fileUrl) {
        const splitPath = selectedDoc.fileUrl.split("/uploads/accounts/");
        if (splitPath.length > 1) {
          originalPath = splitPath[1];
        }
        // console.log("📌 Original document path:", originalPath);
      }
      const newStatus =
        action === "approve" ? "approvalCompleted" : "canceledApproval";
      await updateStatus(
        { path: originalPath },
        "authStatus",
        newStatus,
        action,
        cancelReason,
        accountName,
      );
      setOpenViewer(false);
      setCancelDialogOpen(false);
      setCancelReason("");
      fetchFolderTree(accountId);
    } catch (error) {
      logger.error(`❌ Error performing ${action} approval:`, error);
      if (error.response)
        logger.error("Response data:", error.response.data);
    }
  };

  const handleCloseViewer = () => {
    setOpenViewer(false);
    setSelectedDoc(null);
    setViewerMaximized(false);
  };

  const handleCancelClick = () => {
    setCancelDialogOpen(true);
  };

  const confirmCancel = () => {
    if (selectedDoc) {
      handleApprovalAction(selectedDoc._id, "cancel", cancelReason);
    }
  };

  const INVOICE_LOCK_STATUSES = ["pendingpayment", "paymentcompleted"];
  const invoiceStatusTextMap = {
    pendingpayment: "Needs payment",
    paymentcompleted: "Paid",
  };
  const approvalStatusTextMap = {
    sendForApproval: "Sent for approval",
    pendingApproval: "Needs approval",
    canceledApproval: "Disapproved",
    approvalCompleted: "Approved",
  };
  // const statusTextMap = {
  //   sendForSignature: "Send for Sign",
  //   pendingSignature: "Waiting for Signature",
  //   signatureCompleted: "Signature Received",
  // };
  // v1.45.0: the design's words ("Needs signature", "Signed", ...).
  const statusTextMap = {
    sendForSignature: "Sent for signature",
    pendingSignature: "Needs signature",
    partiallySigned: "Partially signed",
    signatureCompleted: "Signed",
  };
  const formatUploadedAt = (dateValue) => {
    if (!dateValue) return "";
    if (
      typeof dateValue === "string" &&
      /^[A-Z]{3}-\d{2} \d{4}$/.test(dateValue)
    ) {
      return dateValue;
    }
    const date = new Date(dateValue);
    if (isNaN(date)) return dateValue;
    return date
      .toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      })
      .toUpperCase()
      .replace(",", "")
      .replace(" ", "-");
  };

  const UploadedInfo = ({ meta }) => {
    if (!meta?.uploadedAt) return null;
    return (
      <span className="tabular-nums">
        {formatUploadedAt(meta.uploadedAt)}
      </span>
    );
  };

  const getStatusChip = (meta, isFolder) => {
    if (isFolder) return null;
    const chips = [];
    // if (SIGN_STATUSES.includes(meta.signStatus)) {
    //   let color = "gray";
    //   if (meta.signStatus === "pendingSignature") color = "orange";
    //   if (meta.signStatus === "signatureCompleted") color = "green";
    //   chips.push(
    //     <span
    //       key="signChip"
    //       className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${
    //         color === "orange"
    //           ? "border-orange-500 text-orange-700 bg-orange-50"
    //           : color === "green"
    //             ? "border-green-500 text-green-700 bg-green-50"
    //             : "border-gray-500 text-gray-700 bg-gray-50"
    //       }`}
    //     >
    //       {statusTextMap[meta.signStatus]}
    //     </span>,
    //   );
    // }
          if (SIGN_STATUSES.includes(meta.signStatus)) {
      let color = "gray";
      let signText = statusTextMap[meta.signStatus];
      if (meta.signStatus === "pendingSignature") color = "orange";
      if (meta.signStatus === "signatureCompleted") color = "green";

      const signers = Array.isArray(meta.signers) ? meta.signers : [];

      if (meta.signStatus === "partiallySigned") {
        color = "blue";
        const signedCount =
          meta.signedCount ?? signers.filter((s) => s.signed).length;
        const totalSigners = meta.totalSigners ?? signers.length;
        signText = `Partially signed (${signedCount}/${totalSigners})`;
      }

      chips.push(
        <div
          key="signChip"
          style={{ display: "flex", flexDirection: "column", gap: 4 }}
        >
          <span
            className={chipClass(color, "w-fit")}
          >
            {signText}
          </span>

          {meta.signStatus === "partiallySigned" &&
            signers.map((s, idx) => (
              <span
                key={s.email || idx}
                title={s.email}
                className={`whitespace-nowrap text-[11px] ${
                  s.signed
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "font-semibold text-amber-700 dark:text-amber-400"
                }`}
              >
                {s.signed ? "✓" : "⏳"}{" "}
                {(s.name || s.email || "").replace(/\s+/g, " ").trim()}
                {s.signed ? " – Signed" : " – Not signed yet"}
              </span>
            ))}
        </div>,
      );
    }
    if (APPROVAL_STATUSES.includes(meta.authStatus)) {
      let color = "gray";
      let chip;
      if (meta.authStatus === "pendingApproval") color = "orange";
      if (meta.authStatus === "approvalCompleted") color = "green";
      if (meta.authStatus === "canceledApproval") color = "red";
      if (meta.authStatus === "canceledApproval" && meta.cancelReason) {
        chip = (
          <div
            className="relative inline-block group"
            key="approvalCanceledChip"
          >
            <span className={chipClass("red", "cursor-pointer")}>
              Disapproved
            </span>
            <div className="absolute z-10 hidden group-hover:block rounded-md bg-foreground px-2 py-1 -mt-8 text-xs text-background shadow-pop whitespace-nowrap">
              {meta.cancelReason}
            </div>
          </div>
        );
      } else {
        chip = (
          <span
            key="approvalChip"
            className={chipClass(color)}
          >
            {approvalStatusTextMap[meta.authStatus]}
          </span>
        );
      }
      chips.push(chip);
    }
    if (INVOICE_LOCK_STATUSES.includes(meta.lockInvoiceStatus)) {
      let color = "gray";
      if (meta.lockInvoiceStatus === "pendingpayment") color = "orange";
      if (meta.lockInvoiceStatus === "paymentcompleted") color = "green";
      chips.push(
        <span
          key="invoiceLockChip"
          className={chipClass(color)}
        >
          {invoiceStatusTextMap[meta.lockInvoiceStatus]}
        </span>,
      );
    }
    if (chips.length === 0) return null;
    // return <div className="flex gap-1">{chips}</div>;
          return <div className="flex flex-wrap items-start gap-1">{chips}</div>;
  };

  const findNewSystemTag = (item) => {
    // console.log("Finding 'New' tag in item:", item);
    const newTag = item.meta?.newTags?.find(
      (tag) => tag.isSystemTag && tag.tagName === "New",
    );
    if (newTag) return newTag;
    if (item.children && item.children.length > 0) {
      for (const child of item.children) {
        const childTag = findNewSystemTag(child);
        if (childTag) return childTag;
      }
    }
    return null;
  };

  // Helper function to get menu items based on item type
  const getMenuItems = (item) => {
    if (item.isParent) {
      return [
        {
          name: "Create New Folder",
          icon: FolderPlus,
          action: "createFolder",
        },
      ];
    }

    if (item.isFile) {
      // A seal restricts what the client may CHANGE, not what they may
      // read. Opening and downloading stay available on a sealed document;
      // rename, move and delete below do not.
      const isLocked = item.meta?.readOnly === true;
      return [
        // Opening a document previously meant clicking the row, which
        // takes over the current page. This gives an explicit way to
        // send it to its own tab and keep what you were looking at.
        // Not offered while payment, approval or a signature must come
        // first (PMS-109): it opened an invoice-locked file unpaid.
        ...(opensDirectly(item.meta)
          ? [
              {
                name: "Open in New Tab",
                icon: ExternalLink,
                action: "openInNewTab",
              },
              { separator: true },
            ]
          : []),
        {
          name: "Rename",
          icon: PencilLine,
          action: "rename",
          disabled: isLocked,
        },
        {
          name: "Move",
          icon: FolderInput,
          action: "move",
          disabled: isLocked,
        },
        {
          // Saving a copy reads the document, it does not change it.
          name: "Download",
          icon: Download,
          action: "download",
        },
        { separator: true },
        {
          name: "Delete",
          icon: Trash2,
          action: "delete",
          danger: true,
          disabled: isLocked,
        },
      ];
    }

    if (item.isFolder) {
      const isLocked = item.meta?.readOnly === true;
      const isRead = item.meta?.readStatus === true;
      return [
        {
          name: "New Folder",
          icon: FolderPlus,
          action: "createFolder",
          disabled: isLocked,
        },
        {
          name: "Upload File",
          icon: Upload,
          action: "uploadFile",
          disabled: isLocked,
        },
        {
          name: "Upload Folder",
          icon: FolderUp,
          action: "uploadFolder",
          disabled: isLocked,
        },
        { separator: true },
        {
          name: "Rename",
          icon: PencilLine,
          action: "rename",
          disabled: isLocked,
        },
        {
          name: "Move",
          icon: FolderInput,
          action: "move",
          disabled: isLocked,
        },
        { separator: true },
        {
          name: isRead ? "Mark as Unread" : "Mark as Read",
          icon: isRead ? Mail : MailOpen,
          action: "toggleReadStatus",
          disabled: isLocked,
        },
        {
          name: isLocked ? "Unlock" : "Lock",
          icon: Lock,
          action: "toggleReadOnly",
          disabled: isLocked,
        },
        { separator: true },
        {
          name: "Delete",
          icon: Trash2,
          action: "delete",
          danger: true,
          disabled: isLocked,
        },
      ];
    }

    return [];
  };

  // A row's menu choice, for that row's item (the menu passes it in).
  const handleMenuAction = (action, item) => {
    if (!item) return;

    // The drawers start from this item.
    setSelectedFolderForMenu(item);

    switch (action) {
      case "createFolder":
        setNewFolderDrawerOpen(true);
        break;
      case "rename":
        SetRenameDrawer(true);
        break;
      case "move":
        setMoveDrawerOpen(true);
        break;
      case "delete":
        // Opened once the menu has closed: a dialog opening in the same
        // render as the menu closing fights it for focus.
        setTimeout(() => setTrashConfirm({ bulk: false, items: [item] }), 0);
        break;
      case "download":
        handleDownloadFile(item);
        break;
      case "openInNewTab":
        // Called straight from the menu click with no await in between, so
        // the browser still treats it as user-initiated and does not block
        // the new tab.
        openDocument(item.path, item.name);
        break;
      case "uploadFile":
        setFileUploadDrawerOpen(true);
        break;
      case "uploadFolder":
        // Was setFolderUploadDrawerOpen, which does not exist: the item
        // threw instead of opening the folder upload.
        setFolderUploaDrawerOpen(true);
        break;
      case "toggleReadStatus":
        toggleReadStatus(item);
        break;
      case "toggleReadOnly":
        toggleReadOnly(item);
        break;
      default:
        break;
    }
  };
  // ── The open folder ─────────────────────────────────────────────────────
  // null = the top level ("All folders"). A folder that has gone (trashed,
  // moved, or a stale ?folder= link) falls back to the top level.
  const chain = useMemo(
    () => folderChain(folderTree, currentPath),
    [folderTree, currentPath],
  );
  useEffect(() => {
    if (currentPath && loaded && folderTree.length && chain === null) {
      setCurrentPath(null);
    }
  }, [currentPath, loaded, folderTree, chain]);
  const openChain = chain || [];
  const currentFolder = openChain[openChain.length - 1] || null;
  const currentInsideFirm = isInsideFirm(openChain);
  // The client may add to the open folder unless it is the firm's (or inside
  // it) or sealed. The top level counts as addable: uploads there go to
  // "Client Uploaded Documents".
  const currentEditable = !currentInsideFirm && !currentFolder?.meta?.readOnly;
  const currentItems = useMemo(
    () => sortItems(childrenAt(folderTree, currentFolder ? currentFolder.path : null)),
    [folderTree, currentFolder],
  );
  const selectableHere = currentItems
    .filter((item) => isSelectable(item, currentInsideFirm))
    .map((item) => item.path);
  const allSelected =
    selectableHere.length > 0 && selectableHere.every((p) => selectedItems.has(p));

  const waiting = useMemo(
    () => waitingForClient(folderTree, targetEmail),
    [folderTree, targetEmail],
  );

  const openFolder = (path) => {
    setCurrentPath(path || null);
    setSelectedItems(new Set());
    setTreeOpen(false);
    if (path) {
      setExpandedFolders((prev) => {
        const next = { ...prev };
        ancestorPaths(path).forEach((p) => {
          next[p] = true;
        });
        return next;
      });
    }
  };

  const toggleFolder = (path) => {
    setExpandedFolders((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  // New folder / Upload start in the open folder; at the top level, in
  // "Client Uploaded Documents".
  const startIn = (openDrawer) => {
    const target =
      currentFolder ||
      folderTree.find(
        (item) =>
          item.type === "folder" &&
          item.name?.trim().toLowerCase() === "client uploaded documents",
      ) ||
      null;
    setSelectedFolderForMenu(target);
    openDrawer(true);
  };

  // ── One row (list) or card (grid) ───────────────────────────────────────
  const rowInfo = (item) => {
    const fullPath = item.path;
    const meta = item.meta || {};
    const isFolder = item.type === "folder";
    const insideRestricted = currentInsideFirm || isFirmFolder(item);
    // The firm's folder and everything in it: no menu, files only download.
    const hideMenu = insideRestricted;
    const allowDownload = currentInsideFirm && !isFolder;
    const isDownloadRestricted =
      meta.authStatus === "pendingApproval" ||
      meta.signStatus === "pendingSignature" ||
      meta.lockInvoiceStatus === "pendingpayment";
    const downloadTooltip = isDownloadRestricted
      ? "You do not have access to download this document"
      : "Download file";

    // PMS-109: real links for the browser's "Open in new tab / window".
    // A file waiting on payment, approval or a signature gets none - its
    // click shows that step first, and a link would go round it. Nor does
    // a file no tab can show (a .zip, say), which can only download.
    const fileHref =
      !isFolder && opensDirectly(meta)
        ? previewUrl(
            `${process.env.REACT_APP_FOLDER_MANAGEMENT}/uploads/accounts/${fullPath}`,
            item.name,
          )
        : null;
    const folderHref = isFolder
      ? withQuery(documentsHref, "folder", fullPath)
      : null;

    const handleSafeFileClick = () => {
      // Sealed is view-only, not unopenable - see handleFileClick.
      if (!isFolder) handleFileClick(fullPath, item.name, meta);
    };
    // A plain click stays this page's own; any other click on a link
    // (Ctrl/Cmd/Shift, middle button) is the browser's.
    const handleFileLinkClick = (e) => {
      e.stopPropagation();
      if (!isPlainLeftClick(e)) {
        // Opened elsewhere by the browser: still record the view.
        accountDocsAPI
          .viewDocument({ filePath: fullPath, accountId, accountName })
          .catch(() => {});
        return;
      }
      e.preventDefault();
      handleSafeFileClick();
    };
    const handleFolderLinkClick = (e) => {
      e.stopPropagation();
      if (!isPlainLeftClick(e)) return;
      e.preventDefault();
      openFolder(fullPath);
    };

    const isClientUploadedDocs =
      item.name?.toLowerCase() === "client uploaded documents";
    const menuTarget = {
      ...item,
      fullPath,
      isFile: !isFolder,
      isFolder,
      isParent: (!item.path.includes("/") && isFolder) || isClientUploadedDocs,
    };

    return {
      fullPath,
      meta,
      isFolder,
      isSelected: selectedItems.has(fullPath),
      selectable: isSelectable(item, currentInsideFirm),
      hideMenu,
      allowDownload,
      isDownloadRestricted,
      downloadTooltip,
      fileHref,
      folderHref,
      handleSafeFileClick,
      handleFileLinkClick,
      handleFolderLinkClick,
      menuTarget,
      inheritedNewTag: isFolder ? findNewSystemTag(item) : null,
    };
  };

  const rowMenu = (item, info, className) => (
    <DropdownMenu onOpenChange={setMenuOpen}>
      <DropdownMenuTrigger
        aria-label={`Actions for ${item.name}`}
        className={cn(
          "inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-muted",
          className,
        )}
      >
        <EllipsisVertical className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {getMenuItems(info.menuTarget).map((menuItem, idx) =>
          menuItem.separator ? (
            <DropdownMenuSeparator key={`separator-${idx}`} />
          ) : (
            <DropdownMenuItem
              key={menuItem.name}
              disabled={menuItem.disabled}
              onSelect={() => handleMenuAction(menuItem.action, info.menuTarget)}
              className={menuItem.danger ? "text-destructive focus:text-destructive" : undefined}
            >
              <menuItem.icon /> {menuItem.name}
            </DropdownMenuItem>
          ),
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const downloadButton = (item, info) => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span>
            <button
              type="button"
              aria-label={`Download ${item.name}`}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                info.isDownloadRestricted
                  ? "cursor-not-allowed opacity-40"
                  : "hover:bg-muted hover:text-foreground",
              )}
              disabled={info.isDownloadRestricted}
              onClick={(e) => {
                e.stopPropagation();
                if (info.isDownloadRestricted) return;
                handleDownloadFile(item);
              }}
            >
              <Download className="h-4 w-4" />
            </button>
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <p>{info.downloadTooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  const rowActions = (item, info, className) => (
    <>
      {!info.hideMenu && rowMenu(item, info, className)}
      {info.allowDownload && downloadButton(item, info)}
    </>
  );

  const tagChips = (item, info) => (
    <>
      {info.inheritedNewTag && (
        <span
          className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium text-white"
          style={{ backgroundColor: info.inheritedNewTag.tagColour }}
        >
          {info.inheritedNewTag.tagName}
        </span>
      )}
      {/* A seal is a status, not a failure - the client can still read the
          document, just not change it. Blue "Sealed", as in the admin. */}
      {info.meta.readOnly && (
        <span title="Sealed - view only" className={chipClass("blue")}>
          Sealed
        </span>
      )}
      {!info.isFolder &&
        info.meta.newTags?.map((tag, index) => (
          <span
            key={index}
            className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium text-white"
            style={{ backgroundColor: tag.tagColour }}
          >
            {tag.tagName}
          </span>
        ))}
      {!currentFolder && isFirmFolder(item) && (
        <Badge variant="neutral">
          <Lock className="h-3 w-3" aria-hidden="true" />
          Read only
        </Badge>
      )}
    </>
  );

  const nameLinkClass =
    "group/name flex min-w-0 items-center gap-2.5 text-left font-medium text-foreground no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

  const renderListRow = (item) => {
    const info = rowInfo(item);
    const { fileHref, folderHref } = info;
    const status = getStatusChip(info.meta, info.isFolder);
    return (
      <TableRow
        key={info.fullPath}
        data-doc-path={info.fullPath}
        data-state={info.isSelected ? "selected" : undefined}
        className="group"
      >
        <TableCell className="w-12 py-2 pr-0">
          <input
            type="checkbox"
            aria-label={`Select ${item.name}`}
            className="h-4 w-4 rounded border-input accent-[hsl(var(--primary))] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
            checked={info.isSelected}
            disabled={!info.selectable}
            onChange={() => {
              if (!info.selectable) return;
              handleSelectItem(info.fullPath);
            }}
          />
        </TableCell>
        <TableCell className="max-w-0 py-2 sm:max-w-none">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
            {info.isFolder ? (
              <a href={folderHref} onClick={info.handleFolderLinkClick} className={nameLinkClass}>
                <FolderGlyph sealed={info.meta.readOnly} />
                <span className="truncate underline-offset-4 group-hover/name:underline">{item.name}</span>
              </a>
            ) : fileHref ? (
              <a
                href={fileHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={info.handleFileLinkClick}
                className={nameLinkClass}
              >
                <FileTypeIcon name={item.name} tile={false} />
                <span className="truncate underline-offset-4 group-hover/name:underline">{item.name}</span>
              </a>
            ) : (
              <button type="button" onClick={info.handleSafeFileClick} className={nameLinkClass}>
                <FileTypeIcon name={item.name} tile={false} />
                <span className="truncate underline-offset-4 group-hover/name:underline">{item.name}</span>
              </button>
            )}
            {tagChips(item, info)}
          </div>
          {/* phones and tablets: status under the name */}
          {status && <div className="mt-1.5 pl-[26px] lg:hidden">{status}</div>}
        </TableCell>
        <TableCell className="hidden py-2 lg:table-cell">{status}</TableCell>
        <TableCell className="hidden whitespace-nowrap py-2 tabular-nums text-muted-foreground md:table-cell">
          {info.isFolder ? itemsLabel(item) : <UploadedInfo meta={info.meta} />}
        </TableCell>
        <TableCell className="hidden py-2 text-muted-foreground xl:table-cell">
          {info.meta.uploadedBy || "System"}
        </TableCell>
        <TableCell className="w-12 py-2 text-right">
          <div className="inline-flex items-center">{rowActions(item, info)}</div>
        </TableCell>
      </TableRow>
    );
  };

  const renderGridCard = (item) => {
    const info = rowInfo(item);
    const status = getStatusChip(info.meta, info.isFolder);
    return (
      <li key={info.fullPath} data-doc-path={info.fullPath} className="group relative">
        <button
          type="button"
          onClick={() => (info.isFolder ? openFolder(info.fullPath) : info.handleSafeFileClick())}
          className="flex h-full w-full flex-col items-start gap-3 rounded-lg border bg-card p-3.5 text-left shadow-xs transition-[border-color,box-shadow,background-color] hover:border-line-strong hover:shadow-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {info.isFolder ? (
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-500/10" aria-hidden="true">
              <FolderGlyph sealed={info.meta.readOnly} className="h-5 w-5" />
            </span>
          ) : (
            <FileTypeIcon name={item.name} className="h-10 w-10 [&_svg]:h-5 [&_svg]:w-5" />
          )}
          <span className="w-full min-w-0 pr-6">
            <span className="block truncate text-sm font-medium text-foreground">{item.name}</span>
            <span className="block truncate text-xs text-muted-foreground">
              {info.isFolder ? itemsLabel(item) : <UploadedInfo meta={info.meta} />}
            </span>
            {(status || info.meta.readOnly) && (
              <span className="mt-1.5 flex flex-wrap gap-1">
                {info.meta.readOnly && (
                  <span title="Sealed - view only" className={chipClass("blue")}>
                    Sealed
                  </span>
                )}
                {status}
              </span>
            )}
          </span>
        </button>
        <div className="absolute right-2 top-2 flex items-center">
          {rowActions(item, info, "opacity-70 group-hover:opacity-100 data-[state=open]:opacity-100")}
        </div>
      </li>
    );
  };

  // Auto refresh. Only ever sets the tree; a failed refresh keeps the tree
  // as it is. Paused while anything is open or in progress.
  const refreshTreeQuietly = async () => {
    const res = await accountDocsAPI.clientListFoldersAndFiles(accountId);
    // keepIfSame: a tick that finds nothing new does not re-render.
    if (res.data?.contents) setFolderTree(keepIfSame(res.data.contents));
  };

  useAutoRefresh(refreshTreeQuietly, {
    // Every 5 seconds rather than 30: a document the firm uploads should
    // show up here almost at once.
    intervalMs: QUICK_INTERVAL_MS,
    enabled:
      Boolean(accountId) &&
      !dialogOpen &&
      !cancelDialogOpen &&
      !invoiceDialogOpen &&
      !payingInline &&
      !openViewer &&
      !menuOpen &&
      !trashConfirm &&
      !newFolderDrawerOpen &&
      !folderUploaDrawerOpen &&
      !renameDrawer &&
      !fileUploadDrawerOpen &&
      !moveDrawerOpen &&
      !bulkMoveDrawerOpen &&
      !bulkOperationLoading,
  });

  const emptyTitle = currentFolder ? `“${currentFolder.name}” is empty` : "No folders yet";
  const toolbarButton =
    "[&_svg]:h-4 [&_svg]:w-4";

  return (
    <div className="min-h-screen bg-background">
      <div className="page-container space-y-6 py-6 sm:py-8">
        <PageHeader
          title="Documents"
          description="Your uploaded documents, and the files your firm has shared with you."
        />

        <WaitingPanel
          waiting={waiting}
          onReview={(item) => handleFileClick(item.path, item.name, item.meta || {})}
        />

        {/* Bulk actions */}
        {selectedItems.size > 0 && (
          <div className="rounded-xl border border-primary/20 bg-primary/[0.04] px-4 py-3 shadow-xs">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10" aria-hidden="true">
                  <CheckCircle2 className="h-[18px] w-[18px] text-primary" />
                </span>
                <div>
                  <p className="font-semibold text-foreground">
                    {selectedItems.size} item(s) selected
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Move, delete or download them together
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => setBulkMoveDrawerOpen(true)} disabled={bulkOperationLoading}>
                  <FolderInput />
                  Move
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:bg-destructive/5 hover:text-destructive"
                  onClick={() =>
                    setTrashConfirm({
                      bulk: true,
                      items: Array.from(selectedItems).map(
                        (p) => itemAtPath(folderTree, p) || { path: p, name: p.split("/").pop() },
                      ),
                    })
                  }
                  disabled={bulkOperationLoading}
                >
                  <Trash2 />
                  Delete
                </Button>
                <Button size="sm" onClick={handleBulkDownload} disabled={bulkOperationLoading}>
                  <Download />
                  Download
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setSelectedItems(new Set())} disabled={bulkOperationLoading}>
                  Clear
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Folder explorer, as in the design: folder tree on the left,
            path, actions and the open folder's contents on the right. */}
        <div className="overflow-hidden rounded-xl border bg-card shadow-card">
          {!loaded ? (
            <div className="flex flex-col gap-3 p-6" aria-busy="true" aria-label="Loading documents">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-4 w-4 rounded" />
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="ml-auto h-4 w-20" />
                </div>
              ))}
            </div>
          ) : error && folderTree.length === 0 ? (
            <EmptyState
              icon={TriangleAlert}
              title="We couldn’t load your documents"
              description="Check your connection and try again."
              action={
                <Button variant="outline" size="sm" onClick={() => fetchFolderTree(accountId)}>
                  <RefreshCw />
                  Try again
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)]">
              {/* Left: folder tree */}
              <div className="border-b bg-subtle/50 lg:border-b-0 lg:border-r">
                {/* Phones and tablets: the tree opens from this button */}
                <button
                  type="button"
                  onClick={() => setTreeOpen((o) => !o)}
                  aria-expanded={treeOpen}
                  aria-controls="folder-tree"
                  className="flex h-12 w-full items-center gap-2.5 px-4 text-left text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring lg:hidden"
                >
                  <FolderOpen className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">
                    Folders <span className="font-normal text-muted-foreground">· {currentFolder ? currentFolder.name : "All folders"}</span>
                  </span>
                  <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", treeOpen && "rotate-180")} aria-hidden="true" />
                </button>
                <nav
                  id="folder-tree"
                  aria-label="Folder tree"
                  className={cn("p-2 lg:block", treeOpen ? "block border-t lg:border-t-0" : "hidden")}
                >
                  <div className="hidden px-2 pb-1.5 pt-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground lg:block">
                    Folders
                  </div>
                  <FolderSidebarTree
                    items={folderTree}
                    currentPath={currentFolder ? currentFolder.path : null}
                    expanded={expandedFolders}
                    onToggle={toggleFolder}
                    onOpen={openFolder}
                  />
                </nav>
              </div>

              {/* Right: path, actions, contents */}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5 sm:px-4">
                  <FolderBreadcrumbs chain={openChain} onOpen={openFolder} />
                  <div role="toolbar" aria-label="Folder actions" className="flex flex-wrap items-center gap-2">
                    <LayoutToggle layout={layout} onChange={setLayout} />
                    <Button type="button" variant="ghost" size="sm" className={cn("h-8 text-muted-foreground", toolbarButton)} onClick={handleTrashClick}>
                      <Trash2 />
                      Trash
                    </Button>
                    {currentEditable ? (
                      <>
                        <Button type="button" variant="outline" size="sm" className={cn("h-8", toolbarButton)} onClick={() => startIn(setNewFolderDrawerOpen)}>
                          <FolderPlus />
                          New folder
                        </Button>
                        <Button type="button" variant="outline" size="sm" className={cn("h-8", toolbarButton)} onClick={() => startIn(setFolderUploaDrawerOpen)}>
                          <FolderUp />
                          Upload folder
                        </Button>
                        <Button type="button" size="sm" className={cn("h-8", toolbarButton)} onClick={() => startIn(setFileUploadDrawerOpen)}>
                          <Upload />
                          Upload file
                        </Button>
                      </>
                    ) : (
                      <Badge variant="neutral" shape="pill" className="h-8 px-3">
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        Read only
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Read-only notice inside the firm's folder or a sealed one */}
                {currentFolder && !currentEditable && (
                  <p className="flex items-center gap-2 border-b bg-subtle px-4 py-2.5 text-sm text-muted-foreground">
                    <Lock className="h-4 w-4 flex-none" aria-hidden="true" />
                    {currentInsideFirm
                      ? "Shared with you by your firm. You can open and download these files, but not change them."
                      : "This folder is sealed. You can open its files, but not change them."}
                  </p>
                )}

                {currentItems.length === 0 ? (
                  <div className="p-4 sm:p-6">
                    <div className="rounded-xl border-2 border-dashed bg-subtle/40">
                      {currentEditable ? (
                        <EmptyState
                          icon={FolderOpen}
                          title={emptyTitle}
                          description="Upload files or create a folder to organise this space."
                          action={
                            <>
                              <Button size="sm" onClick={() => startIn(setFileUploadDrawerOpen)}>
                                <Upload />
                                Upload files
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => startIn(setNewFolderDrawerOpen)}>
                                <FolderPlus />
                                New folder
                              </Button>
                            </>
                          }
                        />
                      ) : (
                        <EmptyState icon={FolderOpen} title={emptyTitle} description="Nothing has been shared in this folder yet." />
                      )}
                    </div>
                  </div>
                ) : layout === "grid" ? (
                  <ul
                    aria-label={currentFolder ? `Contents of ${currentFolder.name}` : "Top level"}
                    className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 xl:grid-cols-4"
                  >
                    {currentItems.map(renderGridCard)}
                  </ul>
                ) : (
                  <Table aria-label={currentFolder ? `Contents of ${currentFolder.name}` : "Top level"}>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12 pr-0">
                          <input
                            type="checkbox"
                            aria-label="Select all"
                            checked={allSelected}
                            disabled={selectableHere.length === 0}
                            onChange={handleSelectAll}
                            className="h-4 w-4 rounded border-input accent-[hsl(var(--primary))] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
                          />
                        </TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead className="hidden w-48 lg:table-cell">Status</TableHead>
                        <TableHead className="hidden w-36 md:table-cell">Uploaded</TableHead>
                        <TableHead className="hidden w-40 xl:table-cell">Uploaded by</TableHead>
                        <TableHead className="w-12">
                          <span className="sr-only">Actions</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>{currentItems.map(renderListRow)}</TableBody>
                  </Table>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmTrashDialog
        items={trashConfirm?.items}
        busy={trashBusy}
        onCancel={() => setTrashConfirm(null)}
        onConfirm={confirmTrashNow}
      />
      {/* ================= DOCUMENT APPROVAL DIALOG ================= */}
      {openViewer && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md ${
            viewerMaximized ? "p-0" : "p-2 sm:p-4"
          }`}
        >
          {/* Was capped at max-w-5xl with a 75vh frame, which left wide
              margins on every side and a small document. Now uses most of
              the viewport by default, and all of it when maximised. */}
          <div
            className={`w-full bg-card shadow-pop border overflow-hidden ${
              viewerMaximized
                ? "max-w-none h-full rounded-none"
                : "max-w-[92rem] rounded-xl"
            }`}
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-md bg-amber-100 dark:bg-amber-500/15 flex items-center justify-center">
                  <Info className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>

                <div>
                  <h3 className="font-semibold text-foreground text-lg truncate max-w-md">
                    {selectedDoc?.filename || "Document"}
                  </h3>

                  <p className="text-sm text-muted-foreground">
                    Review and approve document
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setViewerMaximized((v) => !v)}
                  title={viewerMaximized ? "Exit full screen" : "Full screen"}
                  aria-label={
                    viewerMaximized ? "Exit full screen" : "Full screen"
                  }
                  className="h-9 w-9 rounded-md hover:bg-accent flex items-center justify-center transition-all"
                >
                  {viewerMaximized ? (
                    <Minimize2 className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <Maximize2 className="w-5 h-5 text-muted-foreground" />
                  )}
                </button>

                <button
                  onClick={handleCloseViewer}
                  className="h-9 w-9 rounded-md hover:bg-accent flex items-center justify-center transition-all"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
            </div>

            <div
              className={`bg-muted ${
                viewerMaximized ? "h-[calc(100vh-5.5rem)]" : "h-[85vh]"
              }`}
            >
              {selectedDoc ? (
                <iframe
                  // #view=FitH tells the built-in PDF viewer to fit the page
                  // to the frame width instead of letterboxing it.
                  src={`${selectedDoc.fileUrl}${
                    selectedDoc.fileUrl?.includes("#") ? "&" : "#"
                  }view=FitH`}
                  title={selectedDoc.filename}
                  className="w-full h-full"
                />
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground">
                  No document selected
                </div>
              )}
            </div>

            {selectedDoc && (
              <div className="flex justify-end gap-3 p-5 border-t border-border bg-card">
                <button
                  className="h-10 px-4 rounded-md text-sm border border-destructive/30 text-destructive hover:bg-destructive/5 font-medium transition-all"
                  onClick={handleCancelClick}
                >
                  Disapprove
                </button>

                <button
                  className="h-10 px-4 rounded-md text-sm bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-xs transition-all"
                  onClick={() =>
                    handleApprovalAction(selectedDoc._id, "approve")
                  }
                >
                  Approve Document
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= CANCEL DIALOG ================= */}
      <dialog
        open={cancelDialogOpen}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md p-4"
        style={{ display: cancelDialogOpen ? "flex" : "none" }}
      >
        <div className="w-full max-w-lg bg-card rounded-xl shadow-pop border overflow-hidden">
          <div className="px-6 py-5 border-b border-border">
            <h3 className="text-lg font-semibold text-foreground">
              Cancel Approval
            </h3>

            <p className="text-sm text-muted-foreground mt-1">
              Please provide a reason for rejection
            </p>
          </div>

          <div className="p-6">
            <label className="block text-sm font-semibold text-foreground mb-2">
              Description
            </label>

            <textarea
              className="w-full min-h-[120px] rounded-lg border border-border bg-card px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 focus:border-ring transition-all resize-none"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Enter rejection reason..."
            />
          </div>

          <div className="flex justify-end gap-3 px-6 py-5 border-t border-border bg-muted/50">
            <button
              className="h-10 px-4 rounded-md text-sm border border-border bg-card hover:bg-accent text-foreground font-medium transition-all"
              onClick={() => setCancelDialogOpen(false)}
            >
              Close
            </button>

            <button
              className="h-10 px-4 rounded-md text-sm bg-destructive hover:bg-destructive/90 text-white font-medium transition-all disabled:opacity-50"
              disabled={!cancelReason.trim()}
              onClick={confirmCancel}
            >
              Submit
            </button>
          </div>
        </div>
      </dialog>

      {/* ================= SIGNATURE DIALOG ================= */}
      {/* ================= SIGNATURE DIALOG ================= */}
      {/* {dialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md p-4">
          <div className="w-full max-w-6xl bg-card rounded-xl shadow-pop border overflow-hidden">
     
            <div className="flex items-center justify-between px-6 py-5 border-b border-border">
              <div>
                <h3 className="text-lg font-semibold text-foreground">
                  Digital Signature
                </h3>

                <p className="text-sm text-muted-foreground mt-1">
                  Complete your signature process securely
                </p>
              </div>

              <button
                onClick={handleCloseDialog}
                className="h-9 w-9 rounded-md hover:bg-accent flex items-center justify-center transition-all"
              >
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

         
            <div className="h-[82vh] overflow-hidden bg-muted">
              {selectedSlug && (
                <div className="w-full h-full bg-white">
                  <DocusealForm
                    src={`https://docuseal.com/s/${selectedSlug}`}
                    email={targetEmail}
                    onComplete={async (data) => {
                      console.log("Post-sign data:", data);

                      try {
                        // ✅ 1. Update submitter status (API.js)
                        const updateSubmitterRes =
                          await esignAPI.updateSubmitterStatus(
                            data.template.external_id,
                            {
                              submitterEmail: targetEmail,
                              submissionId: data.submission_id,
                            },
                          );

                        const updateData = updateSubmitterRes.data;

                        if (updateData.success) {
                          console.log(
                            "✅ Document replaced with latest signature",
                          );

                          if (updateData.allCompleted) {
                            console.log(
                              "🎉 All submitters have completed signing!",
                            );

                            const fullPath = decodeURIComponent(
                              updateData.esignRecord.fileUrl.split(
                                "/uploads/accounts/",
                              )[1],
                            );

                            console.log("Full file path:", fullPath);

                            // ✅ 2. Update status via API.js
                            await updateStatus(
                              {
                                path: fullPath,
                                accountId: accountId,
                                accountName: accountName,
                              },
                              "signStatus",
                              "signatureCompleted",
                            );

                            // ✅ 3. Notify admin via API.js
                            await esignAPI.notifyAdmin({
                              clientName: targetEmail,
                              documentName: selectedSlug,
                              message: "All parties have completed signing",
                              accountId: accountId,
                            });

                            alert(
                              "All signatures completed! Document has been fully executed.",
                            );
                          } else {
                            console.log(
                              `✅ You have signed. Waiting for ${updateData.pendingCount} more signer(s).`,
                            );

                            alert(
                              `Thank you for signing! Waiting for ${updateData.pendingCount} more signer(s) to complete.`,
                            );
                          }
                        } else {
                          alert("Error updating signature status.");
                        }
                      } catch (err) {
                        console.error(
                          "Error handling post-sign actions",
                          err,
                        );
                        alert("Error while updating sign status.");
                      }

                      handleCloseDialog();
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )} */}
{dialogOpen && (
<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md p-4">
  <div className="w-full max-w-6xl bg-card rounded-xl shadow-pop border overflow-hidden flex flex-col max-h-[90vh]">
    {/* Header - fixed height */}
    <div className="flex-shrink-0 flex items-center justify-between px-6 py-5 border-b border-border">
      <div>
        <h3 className="text-lg font-semibold text-foreground">Digital Signature</h3>
        <p className="text-sm text-muted-foreground mt-1">Complete your signature process securely</p>
      </div>
      <button
        onClick={handleCloseDialog}
        className="h-9 w-9 rounded-md hover:bg-accent flex items-center justify-center transition-all"
      >
        <X className="w-5 h-5 text-muted-foreground" />
      </button>
    </div>

    {/* Content - scrollable */}
    <div className="flex-1 overflow-auto bg-muted min-h-0">
      {selectedSlug && (
        <div className="w-full h-full min-h-[600px] bg-white">
          <DocusealForm
                    src={`https://docuseal.com/s/${selectedSlug}`}
                    email={targetEmail}
                    onComplete={async (data) => {
                      logger.log("Post-sign data:", data);

                      try {
                        // ✅ 1. Update submitter status (API.js)
                        const updateSubmitterRes =
                          await esignAPI.updateSubmitterStatus(
                            data.template.external_id,
                            {
                              submitterEmail: targetEmail,
                              submissionId: data.submission_id,
                            },
                          );

                        const updateData = updateSubmitterRes.data;

                        if (updateData.success) {
                          logger.log(
                            "✅ Document replaced with latest signature",
                          );

                          if (updateData.allCompleted) {
                            logger.log(
                              "🎉 All submitters have completed signing!",
                            );

                            const fullPath = decodeURIComponent(
                              updateData.esignRecord.fileUrl.split(
                                "/uploads/accounts/",
                              )[1],
                            );

                            logger.log("Full file path:", fullPath);

                            // ✅ 2. Update status via API.js
                            await updateStatus(
                              {
                                path: fullPath,
                                accountId: accountId,
                                accountName: accountName,
                              },
                              "signStatus",
                              "signatureCompleted",
                            );

                            // ✅ 3. Notify admin via API.js
                            await esignAPI.notifyAdmin({
                              clientName: targetEmail,
                              documentName: selectedSlug,
                              message: "All parties have completed signing",
                              accountId: accountId,
                            });

                            toast.success(
                              "All signatures completed! Document has been fully executed.",
                            );
                          } else {
                            logger.log(
                              `✅ You have signed. Waiting for ${updateData.pendingCount} more signer(s).`,
                            );

                            toast.success(
                              `Thank you for signing! Waiting for ${updateData.pendingCount} more signer(s) to complete.`,
                            );
                          }
                        } else {
                          toast.error("Error updating signature status.");
                        }
                      } catch (err) {
                        logger.error(
                          "Error handling post-sign actions",
                          err,
                        );
                        toast.error("Error while updating sign status.");
                      }

                      handleCloseDialog();
                    }}
                  />
        </div>
      )}
    </div>
  </div>
</div>
)}
      {/* ================= INVOICE DIALOG ================= */}
      {invoiceDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md p-4">
          <div className="w-full max-w-2xl bg-card rounded-xl shadow-pop border overflow-hidden">
            {/* Header */}
            <div className="px-6 py-5 border-b border-border">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">
                    Invoice Details
                  </h3>

                  <p className="text-sm text-muted-foreground mt-1">
                    Review associated invoice information
                  </p>
                </div>

                <button
                  onClick={() => setInvoiceDialogOpen(false)}
                  className="h-9 w-9 rounded-md hover:bg-accent flex items-center justify-center transition-all"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6">
              {selectedInvoiceFile?.meta?.invoices?.length ? (
                <div className="overflow-hidden rounded-lg border border-border">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">
                          Invoice #
                        </th>

                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">
                          Description
                        </th>

                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-muted-foreground">
                          Amount
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-border">
                      {selectedInvoiceFile.meta.invoices.map((invoice) => (
                        <tr
                          key={invoice._id}
                          className="hover:bg-muted/40 transition-colors"
                        >
                          <td className="px-4 py-4 text-sm font-semibold text-foreground">
                            {invoice.invoicenumber}
                          </td>

                          <td className="px-4 py-4 text-sm text-muted-foreground">
                            {invoice.description || "No description"}
                          </td>

                          <td className="px-4 py-4 text-sm font-semibold text-right text-foreground">
                            ${invoice.summary?.total?.toFixed(2) || "0.00"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-14 text-center">
                  <p className="text-muted-foreground">
                    No invoices available for this file.
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            {/* Payment happens here rather than on a separate page, so the
                client never leaves the document they were opening. */}
            {payingInline && (
              <div className="max-h-[60vh] overflow-y-auto border-t border-border px-2 py-2">
                <PayInvoice
                  invoices={selectedInvoiceFile?.meta?.invoices || []}
                  accountName={accountName}
                  onPaid={handlePaidInline}
                  onCancel={() => setPayingInline(false)}
                />
              </div>
            )}

            <div className="flex justify-end gap-3 px-6 py-5 border-t border-border bg-muted/50">
              <button
                className="h-10 px-4 rounded-md text-sm border border-border bg-card hover:bg-accent text-foreground font-medium transition-all"
                onClick={() => {
                  setInvoiceDialogOpen(false);
                  setPayingInline(false);
                }}
              >
                Close
              </button>

              {!payingInline &&
                selectedInvoiceFile?.meta?.invoices?.length > 0 && (
                  <button
                    className="h-10 px-4 rounded-md text-sm bg-primary hover:bg-primary/90 text-white font-medium transition-all shadow-xs"
                    onClick={handlePayInvoice}
                  >
                    Pay Invoice
                  </button>
                )}
            </div>
          </div>
        </div>
      )}
      {/* Drawers - These remain the same */}
      <FileUploadDrawer
        isOpen={fileUploadDrawerOpen}
        onClose={() => setFileUploadDrawerOpen(false)}
        folderTree={folderTree}
        fetchFolderTree={() => fetchFolderTree(accountId)}
        selectedFolderForMenu={selectedFolderForMenu}
      />

      <CreteFolderDrawer
        isOpen={newFolderDrawerOpen}
        onClose={() => {
          setNewFolderDrawerOpen(false);
        }}
        accountId={accountId}
        folderTree={folderTree}
        fetchFolderTree={() => fetchFolderTree(accountId)}
        selectedFolderForMenu={selectedFolderForMenu}
      />

      <FolderUploadDrawer
        isOpen={folderUploaDrawerOpen}
        onClose={() => setFolderUploaDrawerOpen(false)}
        folderTree={folderTree}
        fetchFolderTree={() => fetchFolderTree(accountId)}
        selectedFolderForMenu={selectedFolderForMenu}
      />

      <MoveDrawer
        isOpen={moveDrawerOpen}
        onClose={() => {
          setMoveDrawerOpen(false);
        }}
        folderTree={folderTree}
        fetchFolderTree={() => fetchFolderTree(accountId)}
        selectedFolderForMenu={selectedFolderForMenu}
      />

      <RenameDrawer
        isOpen={renameDrawer}
        onClose={() => {
          SetRenameDrawer(false);
        }}
        folderTree={folderTree}
        fetchFolderTree={() => fetchFolderTree(accountId)}
        selectedFolderForMenu={selectedFolderForMenu}
      />

      <MoveDrawer
        isOpen={bulkMoveDrawerOpen}
        onClose={() => setBulkMoveDrawerOpen(false)}
        folderTree={folderTree}
        fetchFolderTree={() => fetchFolderTree(accountId)}
        isBulkOperation={true}
        selectedPaths={Array.from(selectedItems)}
        onMoveComplete={(targetPath) => {
          logger.log("Bulk move completed to:", targetPath);
          setSelectedItems(new Set());
        }}
      />
    </div>
  );
};

export default DocsFolderTree;
