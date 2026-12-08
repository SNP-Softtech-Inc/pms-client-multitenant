import React, { useState, useEffect, useContext } from "react";
import {
  Folder as FolderIcon,
  InsertDriveFile as FileIcon,
  Lock as LockIcon,
  // LockOpen as LockOpenIcon,
} from "@mui/icons-material";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import DriveFolderUploadIcon from "@mui/icons-material/DriveFolderUpload";
import { Eye, PenTool, Stamp, Lock } from "lucide-react";
import {
  Folder as FolderClosedIcon,
  FolderOpen as FolderOpenIcon,
} from "lucide-react";
import { EllipsisVertical, Info, TriangleAlert } from "lucide-react";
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
import FileUploadDrawer from "./drawers/FileUploadDrawer";
import CreteFolderDrawer from "./drawers/CreteFolderDrawer";
import FolderUploadDrawer from "./drawers/FolderUploadDrawer";
import RenameDrawer from "./drawers/RenameDrawer";
import MoveDrawer from "./drawers/MoveDrawer";
import ParentFolderMenu from "./ParentFolderMenu";
//import FolderMenu from "./FolderMenu";
// import FileMenu from "./FileMenu";
import {
  FaFilePdf,
  FaFileWord,
  FaFileExcel,
  FaFileImage,
  FaFileAlt,
} from "react-icons/fa";
import axios from "axios";
import { AiFillFileUnknown } from "react-icons/ai";
import { DocusealForm } from "@docuseal/react";
// import { toast } from "material-react-toastify";
import CancelIcon from "@mui/icons-material/Cancel";
import DownloadIcon from "@mui/icons-material/Download";
import DeleteIcon from "@mui/icons-material/Delete";
import DriveFileMoveIcon from "@mui/icons-material/DriveFileMove";
import {
  accountsAPI,
  accountDocsAPI,
  invoiceAPI,
  esignAPI,
} from "../services/api";
import { X, Maximize2, Minimize2 } from "lucide-react";
import PayInvoice from "../pages/Billing/PayInvoice";
import { CheckCircle2 } from "lucide-react";
import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react";
import {
  ChevronDownIcon,
  FolderPlusIcon,
  ArrowUpTrayIcon, // For upload file
  // FolderIcon,       // For upload folder (alternative)
  PencilIcon,
  ArrowRightCircleIcon,
  LockClosedIcon,
  LockOpenIcon,
  TrashIcon,
  ArrowTopRightOnSquareIcon,
  ArrowDownTrayIcon,
  DocumentArrowUpIcon, // Alternative for file upload
  // FolderOpenIcon        // Alternative for folder upload
} from "@heroicons/react/24/outline";
import { useToast } from "../hooks/useToast";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../components/ui/tooltip";
import logger from "../lib/logger";

const DocsFolderTree = () => {
  const [accountId, setAccountId] = useState(
    sessionStorage.getItem("accountId"),
  );
  const SIGNATURE_API = process.env.REACT_APP_ESIGNATURE_API;
  logger.log("acount id for the documentation", accountId);
  const [error, setError] = useState("");
  const toast = useToast();
  const FolderTreeView = ({ accountId }) => {
    logger.log("folder structure of account is", accountId);
    const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
    const [selectedInvoiceFile, setSelectedInvoiceFile] = useState(null);
    // Whether the payment form is showing inside the locked-document dialog.
    const [payingInline, setPayingInline] = useState(false);

    const [expandedFolders, setExpandedFolders] = useState({});
    const [menuAnchorEl, setMenuAnchorEl] = useState(null);
    const [selectedFolderForMenu, setSelectedFolderForMenu] = useState(null);
    const [newFolderDrawerOpen, setNewFolderDrawerOpen] = useState(null);
    const [folderUploaDrawerOpen, setFolderUploaDrawerOpen] = useState(null);
    const [renameDrawer, SetRenameDrawer] = useState(null);
    const [fileUploadDrawerOpen, setFileUploadDrawerOpen] = useState(null);
    const [moveDrawerOpen, setMoveDrawerOpen] = useState(null);
    const [selectedItemForPopover, setSelectedItemForPopover] = useState(null);
    const [folderTree, setFolderTree] = useState([]);

    // PMS-109: folders and files are real links, so the browser offers
    // "Open link in new tab / window". A folder link is this page with
    // ?folder=<path>; the page then opens that folder and every folder above
    // it, once the tree has loaded.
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
      setTimeout(() => {
        const row = Array.from(document.querySelectorAll("tr[data-doc-path]")).find(
          (el) => el.getAttribute("data-doc-path") === linkedFolder,
        );
        if (row) row.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 300);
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
    const [selectAll, setSelectAll] = useState(false);
    const [bulkMoveDrawerOpen, setBulkMoveDrawerOpen] = useState(false);
    const [bulkOperationLoading, setBulkOperationLoading] = useState(false);

    const handleTrashClick = () => {
      navigate(`/trashDocs`);
    };

    const getAllChildrenPaths = (item) => {
      const paths = [];
      if (item.meta?.readOnly) return paths;
      paths.push(item.path);
      if (item.children && item.children.length > 0) {
        item.children.forEach((child) => {
          paths.push(...getAllChildrenPaths(child));
        });
      }
      return paths;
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

    const handleFolderSelect = (item) => {
      const allChildPaths = getAllChildrenPaths(item);
      setSelectedItems((prev) => {
        const newSet = new Set(prev);
        const allSelected = allChildPaths.every((path) => newSet.has(path));
        if (allSelected) {
          allChildPaths.forEach((path) => newSet.delete(path));
        } else {
          allChildPaths.forEach((path) => newSet.add(path));
        }
        return newSet;
      });
    };

    const isFolderPartiallySelected = (item) => {
      const allChildPaths = getAllChildrenPaths(item);
      const selectedCount = allChildPaths.filter((path) =>
        selectedItems.has(path),
      ).length;
      return selectedCount > 0 && selectedCount < allChildPaths.length;
    };

    const handleSelectAll = () => {
      if (selectAll) {
        setSelectedItems(new Set());
      } else {
        const allPaths = new Set();
        const collectPaths = (items) => {
          items.forEach((item) => {
            allPaths.add(item.path);
            if (item.children && item.children.length > 0) {
              collectPaths(item.children);
            }
          });
        };
        collectPaths(folderTree);
        setSelectedItems(allPaths);
      }
      setSelectAll(!selectAll);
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
        logger.log("response list for accounts", res);

        if (res.status === 200 || res.status === 200) {
          const responseData = res;
          logger.log("janavi patil", responseData.contents);

          if (responseData.data?.contents) {
            setFolderTree(responseData.data.contents);
            checkForPendingApprovals(responseData.data.contents);
          } else {
            setError("Failed to fetch folder tree: Invalid response structure");
          }
        } else {
          setError("Failed to fetch folder tree");
        }
      } catch (err) {
        logger.error("Error fetching folder tree:", err);
        setError(
          "Error fetching folder tree: " + (err.message || "Unknown error"),
        );
      }
    };

    const checkForPendingApprovals = (treeItems) => {
      const pendingApprovalFiles = [];
      const traverseTree = (items) => {
        items.forEach((item) => {
          const meta = item.meta || {};
          if (
            item.type === "file" &&
            meta.authStatus === "pendingApproval" &&
            meta.approvalId
          ) {
            const fileUrl = `${process.env.REACT_APP_FOLDER_MANAGEMENT}/uploads/accounts/${accountId}/${item.path}`;
            pendingApprovalFiles.push({
              _id: meta.approvalId,
              filename: item.name,
              fileUrl: fileUrl,
              description: meta.description || "",
              path: item.path,
            });
          }
          if (item.children && item.children.length > 0) {
            traverseTree(item.children);
          }
        });
      };
      traverseTree(treeItems);
      if (pendingApprovalFiles.length > 0) {
        logger.log("Found pending approval documents:", pendingApprovalFiles);
      }
      return pendingApprovalFiles;
    };

    useEffect(() => {
      if (accountId) {
        fetchFolderTree(accountId);
      }
    }, [accountId]);

    const toggleFolder = (path, isReadOnly) => {
      setExpandedFolders((prev) => ({
        ...prev,
        [path]: !prev[path],
      }));
    };

    const handleMenuOpen = (event, item) => {
      event.stopPropagation();
      const isClientUploadedDocs =
        item.name?.toLowerCase() === "client uploaded documents";
      setSelectedItemForPopover({
        ...item,
        isFile: item.type === "file",
        isFolder: item.type === "folder",
        isParent:
          (!item.path.includes("/") && item.type === "folder") ||
          isClientUploadedDocs,
      });
    };
    const handleMenuClose = () => {
      setSelectedItemForPopover(null);
    };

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
        if (!item?.path) return alert("Invalid item selected");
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

        alert(data?.message || "Status updated successfully");
        fetchFolderTree(accountId);
      } catch (err) {
        logger.error("Error updating status:", err);
        alert("Error updating status");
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
          handleMenuClose();
          alert(data.message || "Updated successfully");
        } else {
          alert("Error: " + (data.message || "Something went wrong"));
        }
      } catch (err) {
        logger.error(err);
        alert("Failed to update read-only status");
      }
    };

    const handleBulkTrash = async () => {
      if (selectedItems.size === 0) {
        toast.warning("Please select items to move to trash");
        return;
      }
      const confirmTrash = window.confirm(
        `Are you sure you want to move ${selectedItems.size} item(s) to trash?`,
      );
      if (!confirmTrash) return;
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
      if (!item?.path) return alert("Invalid path");
      const confirmTrash = window.confirm(
        `Are you sure you want to move "${item.name}" to Trash?`,
      );
      if (!confirmTrash) return;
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
      handleMenuClose();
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
        if (
          meta.newTags?.some((tag) => tag.isSystemTag && tag.tagName === "New")
        ) {
          await accountDocsAPI.removeNewTag({ filePath: fullPath });
          await fetchFolderTree(accountId);
        }
        if (meta.invoiceLock?.length) {
          const invoices = await fetchInvoicesByIds(meta.invoiceLock);
          if (!invoices.length) {
            alert("Failed to fetch invoice details.");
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
            alert("Your session email is missing. Please log in again.");
            return;
          }

          try {
            const response = await esignAPI.getSignatureById(
              meta.esignRequestId,
            );
            const submission = response.data;
            logger.log("Esign submission:", submission);

            if (!Array.isArray(submission?.submitters)) {
              alert("Error loading signature request: Invalid data structure");
              return;
            }

            const mySubmitter = submission.submitters.find(
              (s) => (s.email || "").trim().toLowerCase() === currentEmail,
            );

            // Not a signer on this document
            if (!mySubmitter) {
              alert(
                pendingNames.length
                  ? `You are not a signer on this document.\nWaiting for: ${pendingNames.join(", ")}`
                  : "You are not listed as a signer for this document.",
              );
              return;
            }

            // Logged-in signer has NOT signed yet -> open their form
            if (!mySubmitter.completed_at && mySubmitter.status !== "completed") {
              if (!mySubmitter.slug) {
                alert("Signing link not found for your signer record.");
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
            alert(
              othersPending.length
                ? `You have already signed this document.\nWaiting for: ${othersPending.join(", ")}`
                : "You have already signed this document.",
            );
            setTimeout(() => openDocument(fullPath, fileName), 300);
          } catch (error) {
            logger.error("Error fetching signature details:", error);
            alert("Error loading signature request.");
          }
          return;
        }
        // A sealed document is still readable. The seal exists to stop the
        // client changing or removing it - renaming, moving, deleting and
        // uploading into it all remain blocked below and in the row menu.
        // Refusing to open it as well left the client unable to read their
        // own documents, which the seal was never meant to do.

        // Create VIEW audit
        await accountDocsAPI.viewDocument({
          filePath: fullPath,
          accountId: accountId,
          accountName: accountName,
        });

        openDocument(fullPath, fileName);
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
        alert("Error opening document. Please try again.");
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

    const getFileIcon = (fileName) => {
      const ext = fileName.split(".").pop().toLowerCase();
      switch (ext) {
        case "pdf":
          return <FaFilePdf color="#d32f2f" size={18} />;
        case "jpg":
        case "jpeg":
        case "png":
        case "gif":
          return <FaFileImage color="#1976d2" size={18} />;
        case "doc":
        case "docx":
          return <FaFileWord color="#1565c0" size={18} />;
        case "xls":
        case "xlsx":
          return <FaFileExcel color="#2e7d32" size={18} />;
        case "txt":
        case "md":
          return <FaFileAlt color="#616161" size={18} />;
        default:
          return <AiFillFileUnknown color="#757575" size={18} />;
      }
    };

    const INVOICE_LOCK_STATUSES = ["pendingpayment", "paymentcompleted"];
    const invoiceStatusTextMap = {
      pendingpayment: "Pending Payment",
      paymentcompleted: "Payment Completed",
    };
    const approvalStatusTextMap = {
      sendForApproval: "Send for Approval",
      pendingApproval: "Waiting for Approval",
      canceledApproval: "canceledApproval",
      approvalCompleted: "Approval Completed",
    };
    // const statusTextMap = {
    //   sendForSignature: "Send for Sign",
    //   pendingSignature: "Waiting for Signature",
    //   signatureCompleted: "Signature Received",
    // };
       const statusTextMap = {
      sendForSignature: "Send for Sign",
      pendingSignature: "Waiting for Signature",
      partiallySigned: "Partially Signed",
      signatureCompleted: "Signature Received",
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
        <span className="text-xs font-bold">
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
          signText = `Partially Signed (${signedCount}/${totalSigners})`;
        }

        chips.push(
          <div
            key="signChip"
            style={{ display: "flex", flexDirection: "column", gap: 4 }}
          >
            <span
              className={`inline-flex w-fit items-center px-2 py-0.5 rounded text-xs font-medium border whitespace-nowrap ${
                color === "orange"
                  ? "border-orange-500 text-orange-700 bg-orange-50"
                  : color === "green"
                    ? "border-green-500 text-green-700 bg-green-50"
                    : color === "blue"
                      ? "border-blue-500 text-blue-700 bg-blue-50"
                      : "border-gray-500 text-gray-700 bg-gray-50"
              }`}
            >
              {signText}
            </span>

            {meta.signStatus === "partiallySigned" &&
              signers.map((s, idx) => (
                <span
                  key={s.email || idx}
                  title={s.email}
                  style={{
                    fontSize: 11,
                    fontWeight: s.signed ? 400 : 600,
                    color: s.signed ? "#15803d" : "#c2410c",
                    whiteSpace: "nowrap",
                  }}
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
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border border-red-500 text-red-700 bg-red-50 cursor-pointer">
                Approval Canceled
              </span>
              <div className="absolute z-10 hidden group-hover:block bg-gray-800 text-white text-xs rounded py-1 px-2 -mt-8 whitespace-nowrap">
                {meta.cancelReason}
              </div>
            </div>
          );
        } else {
          chip = (
            <span
              key="approvalChip"
              className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${
                color === "orange"
                  ? "border-orange-500 text-orange-700 bg-orange-50"
                  : color === "green"
                    ? "border-green-500 text-green-700 bg-green-50"
                    : color === "red"
                      ? "border-red-500 text-red-700 bg-red-50"
                      : "border-gray-500 text-gray-700 bg-gray-50"
              }`}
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
            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${
              color === "orange"
                ? "border-orange-500 text-orange-700 bg-orange-50"
                : color === "green"
                  ? "border-green-500 text-green-700 bg-green-50"
                  : "border-gray-500 text-gray-700 bg-gray-50"
            }`}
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
            icon: FolderPlusIcon,
            action: "createFolder",
            color: "text-blue-600",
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
                  icon: ArrowTopRightOnSquareIcon,
                  action: "openInNewTab",
                  color: "text-blue-600",
                },
                { separator: true },
              ]
            : []),
          {
            name: "Rename",
            icon: PencilIcon,
            action: "rename",
            disabled: isLocked,
            color: "text-gray-600",
          },
          {
            name: "Move",
            icon: ArrowRightCircleIcon,
            action: "move",
            disabled: isLocked,
            color: "text-gray-600",
          },
          {
            // Saving a copy reads the document, it does not change it.
            name: "Download",
            icon: ArrowDownTrayIcon,
            action: "download",
            color: "text-gray-600",
          },
          { separator: true },
          {
            name: "Delete",
            icon: TrashIcon,
            action: "delete",
            disabled: isLocked,
            color: "text-red-600",
          },
        ];
      }

      if (item.isFolder) {
        const isLocked = item.meta?.readOnly === true;
        const isRead = item.meta?.readStatus === true;
        return [
          {
            name: "New Folder",
            icon: FolderPlusIcon,
            action: "createFolder",
            disabled: isLocked,
            color: "text-blue-600",
          },
          {
            name: "Upload File",
            icon: ArrowUpTrayIcon,
            action: "uploadFile",
            disabled: isLocked,
            color: "text-emerald-600",
          },
          {
            name: "Upload Folder",
            icon: FolderIcon,
            action: "uploadFolder",
            disabled: isLocked,
            color: "text-amber-600",
          },
          { separator: true },
          {
            name: "Rename",
            icon: PencilIcon,
            action: "rename",
            disabled: isLocked,
            color: "text-indigo-600",
          },
          {
            name: "Move",
            icon: ArrowRightCircleIcon,
            action: "move",
            disabled: isLocked,
            color: "text-purple-600",
          },
          { separator: true },
          {
            name: isRead ? "Mark as Unread" : "Mark as Read",
            icon: isRead ? LockOpenIcon : LockClosedIcon,
            action: "toggleReadStatus",
            disabled: isLocked,
            color: isRead ? "text-green-600" : "text-red-600",
          },
          {
            name: isLocked ? "Unlock" : "Lock",
            icon: LockClosedIcon,
            action: "toggleReadOnly",
            disabled: isLocked,
            color: "text-amber-600",
          },
          { separator: true },
          {
            name: "Delete",
            icon: TrashIcon,
            action: "delete",
            disabled: isLocked,
            color: "text-red-600",
          },
        ];
      }

      return [];
    };
    const [selectedItemForDrawer, setSelectedItemForDrawer] = useState(null);
    // Handle menu actions
    // Update handleMenuAction
    const handleMenuAction = (action) => {
      if (!selectedItemForPopover) return;

      // Store the selected item for the drawer
      setSelectedFolderForMenu(selectedItemForPopover);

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
          trashItem(selectedItemForPopover);
          break;
        case "download":
          handleDownloadFile(selectedItemForPopover);
          break;
        case "openInNewTab":
          // Called straight from the menu click with no await in between, so
          // the browser still treats it as user-initiated and does not block
          // the new tab.
          openDocument(
            selectedItemForPopover.path,
            selectedItemForPopover.name,
          );
          break;
        case "uploadFile":
          setFileUploadDrawerOpen(true);
          break;
        case "uploadFolder":
          setFolderUploadDrawerOpen(true);
          break;
        case "toggleReadStatus":
          toggleReadStatus(selectedItemForPopover);
          break;
        case "toggleReadOnly":
          toggleReadOnly(selectedItemForPopover);
          break;
        default:
          break;
      }

      setSelectedItemForPopover(null);
    };
    const renderTableRows = (
      items,
      level = 0,
      parentPath = "",
      isInsideRestricted = false,
    ) => {
      const sortedItems = [...items].sort((a, b) => {
        if (a.type === "folder" && b.type !== "folder") return -1;
        if (a.type !== "folder" && b.type === "folder") return 1;
        return a.name.localeCompare(b.name);
      });

      return sortedItems.map((item) => {
        // console.log("itemlist", item);

        const fullPath = item.path;
        const meta = item.meta || {};
        const isFolder = item.type === "folder";
        const isSelected = selectedItems.has(fullPath);

        // const restrictedFolderName = "firm documents shared with client";

        // const isRootFolder = level === 0 && isFolder;

        // const isFirmDocsRoot =
        //   isRootFolder &&
        //   item.name?.toLowerCase() === restrictedFolderName.toLowerCase();

        // const insideRestricted = isInsideRestricted || isFirmDocsRoot;

        const restrictedFolderName = "firm docs shared with client";

        // Check current item
        const isRestrictedFolder =
          isFolder &&
          item.name?.trim().toLowerCase() ===
            restrictedFolderName.trim().toLowerCase();

        // Propagate restriction to children
        const insideRestricted = isInsideRestricted || isRestrictedFolder;
        // NEW: Check if item is inside restricted folder (for download permission)
        const isInsideFirmDocs = isInsideRestricted;
        // Hide menu for restricted folder and everything inside it
        const hideMenu = insideRestricted;
        // const hideMenu = insideRestricted;
        // NEW: Allow download for files and folders inside restricted folder
        const allowDownload = isInsideFirmDocs && !isRestrictedFolder;
        const isFolderDownloadRestricted = item.type === "folder";

        const isFileDownloadRestricted =
          meta.authStatus === "pendingApproval" ||
          meta.signStatus === "pendingSignature" ||
          meta.lockInvoiceStatus === "pendingpayment";

        const isDownloadRestricted =
          isFolderDownloadRestricted || isFileDownloadRestricted;

        const downloadTooltip = isFolderDownloadRestricted
          ? "You do not have access to download folders"
          : isFileDownloadRestricted
            ? "You do not have access to download this document"
            : `Download ${item.type === "folder" ? "folder" : "file"}`;
        // Add download handler for restricted folder children
        const handleRestrictedDownload = async (item) => {
          if (item.type === "file") {
            await handleDownloadFile(item);
          } else if (item.type === "folder") {
            // For folders, you might want to zip and download
            await handleDownloadFolder(item);
          }
        };

        // Add folder download handler
        const handleDownloadFolder = async (item) => {
          try {
            const res = await accountDocsAPI.downloadItems({
              paths: item.path,
            });
            const blob = res.data;
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${item.name}_${Date.now()}.zip`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
            toast.success("Folder download started");
          } catch (err) {
            logger.error("Folder download error:", err);
            toast.error("Failed to download folder");
          }
        };

        const isPartiallySelected = isFolder
          ? isFolderPartiallySelected(item)
          : false;

        const handleSafeFileClick = () => {
          // Sealed is view-only, not unopenable - see handleFileClick.
          if (!isFolder) {
            handleFileClick(fullPath, item.name, meta);
          }
        };

        const inheritedNewTag = isFolder ? findNewSystemTag(item) : null;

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
          if (isPlainLeftClick(e)) {
            // The surrounding element toggles the folder.
            e.preventDefault();
            return;
          }
          e.stopPropagation();
        };

        return (
          <React.Fragment key={fullPath}>
            {/* ROW */}
            <tr
              data-doc-path={fullPath}
              className={`
            group transition-all duration-200
            border-b border-slate-100
            hover:bg-gradient-to-r hover:from-blue-50 hover:to-slate-50
            ${
              isSelected
                ? "bg-blue-50 border-blue-100 shadow-inner"
                : "bg-white"
            }
          `}
              style={{
                // Sealed rows are readable, so they take a normal pointer.
                cursor: "pointer",
              }}
            >
              {/* CHECKBOX */}
              <td className="px-5 py-4 w-[60px] align-middle">
                <div className="flex items-center justify-center">
                  {isFolder ? (
                    <input
                      type="checkbox"
                      className="
                    w-4 h-4 rounded-md
                    border-slate-300
                    text-blue-600
                    focus:ring-2 focus:ring-blue-500
                    disabled:opacity-40
                    transition-all
                  "
                      checked={isSelected}
                      ref={(el) => {
                        if (el) {
                          el.indeterminate = isPartiallySelected;
                        }
                      }}
                      disabled={insideRestricted || meta.readOnly}
                      onChange={() => {
                        if (insideRestricted || meta.readOnly) return;

                        handleFolderSelect(item);
                      }}
                    />
                  ) : (
                    <input
                      type="checkbox"
                      className="
                    w-4 h-4 rounded-md
                    border-slate-300
                    text-blue-600
                    focus:ring-2 focus:ring-blue-500
                    disabled:opacity-40
                    transition-all
                  "
                      checked={isSelected}
                      disabled={insideRestricted || meta.readOnly}
                      onChange={() => {
                        if (insideRestricted || meta.readOnly) return;

                        handleSelectItem(fullPath);
                      }}
                    />
                  )}
                </div>
              </td>

              {/* NAME */}
              <td
                className="px-5 py-4"
                style={{
                  paddingLeft: `${level * 22 + 12}px`,
                }}
              >
                <div className="flex items-center gap-2">
                  {/* FOLDER */}
                  {isFolder ? (
                    <>
                      <button
                        className="
                      h-9 w-9 rounded-xl
                      flex items-center justify-center
                      hover:bg-white hover:shadow-sm
                      border border-transparent
                      hover:border-slate-200
                      transition-all duration-200
                      disabled:opacity-50
                    "
                        // Sealing is applied recursively, so leaving this
                        // disabled made every document beneath a sealed folder
                        // unreachable rather than merely unmodifiable.
                        onClick={() => toggleFolder(fullPath, meta.readOnly)}
                      >
                        {expandedFolders[fullPath] ? (
                          <FolderOpenIcon color="#2563eb" className="w-5 h-5" />
                        ) : (
                          <FolderClosedIcon
                            color="#64748b"
                            className="w-5 h-5"
                          />
                        )}
                      </button>

                      <div
                        className="flex items-center flex-wrap gap-2"
                        onClick={() => toggleFolder(fullPath, meta.readOnly)}
                      >
                        <a
                          href={folderHref}
                          onClick={handleFolderLinkClick}
                          className={`
                        text-sm font-semibold tracking-tight
                        text-slate-700 no-underline
                      `}
                        >
                          {item.name}
                        </a>

                        {/* TAG */}
                        {inheritedNewTag && (
                          <span
                            className="
                          inline-flex items-center
                          px-2 py-1 rounded-full
                          text-[10px] font-semibold
                          text-white shadow-sm
                        "
                            style={{
                              backgroundColor: inheritedNewTag.tagColour,
                            }}
                          >
                            {inheritedNewTag.tagName}
                          </span>
                        )}

                        {/* SEALED */}
                        {/* Was "Locked" in red, which reads as an error and no
                            longer matches the admin, where the same state is a
                            blue "Sealed" chip. A seal is a status, not a
                            failure - the client can still read the document,
                            just not change it. */}
                        {meta.readOnly && (
                          <span
                            title="Sealed - view only"
                            className="
                          inline-flex items-center
                          px-2 py-0.5 rounded-md
                          text-[10px] font-semibold
                          text-white shadow-sm
                        "
                            style={{ backgroundColor: "#1976D3" }}
                          >
                            Sealed
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      {/* FILE ICON */}
                      <div
                        className="
                      h-10 w-10 rounded-xl
                      bg-slate-50 border border-slate-200
                      flex items-center justify-center
                      shadow-sm
                      group-hover:bg-white
                    "
                      >
                        {getFileIcon(item.name)}
                      </div>

                      {/* FILE DETAILS */}
                      <div className="flex flex-col gap-1">
                        {fileHref ? (
                          <a
                            href={fileHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={handleFileLinkClick}
                            className={`
                        text-sm font-medium transition-all no-underline
                        ${"text-blue-700 hover:text-blue-800"}
                      `}
                          >
                            {item.name}
                          </a>
                        ) : (
                          <span
                            className={`
                        text-sm font-medium transition-all
                        ${"text-blue-700 hover:text-blue-800"}
                      `}
                            onClick={handleSafeFileClick}
                            style={{ cursor: "pointer" }}
                          >
                            {item.name}
                          </span>
                        )}

                        {/* TAGS */}
                        <div className="flex flex-wrap gap-1">
                          {/* Files carried no sealed marker at all, so a sealed
                              document was indistinguishable from any other once
                              the greyed-out styling was removed in v1.13.0. */}
                          {meta.readOnly && (
                            <span
                              title="Sealed - view only"
                              className="
                              inline-flex items-center
                              px-2 py-0.5 rounded-md
                              text-[10px] font-semibold
                              text-white shadow-sm
                            "
                              style={{ backgroundColor: "#1976D3" }}
                            >
                              Sealed
                            </span>
                          )}

                          {meta.newTags?.map((tag, index) => (
                            <span
                              key={index}
                              className="
                              inline-flex items-center
                              px-2 py-0.5 rounded-full
                              text-[10px] font-semibold
                              text-white shadow-sm
                            "
                              style={{
                                backgroundColor: tag.tagColour,
                              }}
                            >
                              {tag.tagName}
                            </span>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </td>

              {/* STATUS */}
              <td className="px-5 py-4 align-middle">
                <div className="flex items-center">
                  {getStatusChip(meta, isFolder)}
                </div>
              </td>

              {/* UPLOADED DATE */}
              <td className="px-5 py-4 align-middle">
                <div
                  className="
                inline-flex items-center
                px-3 py-1 rounded-full
                bg-slate-100
                text-slate-600
                text-xs font-semibold
              "
                >
                  <UploadedInfo meta={meta} />
                </div>
              </td>

              {/* USER */}
              <td className="px-5 py-4 align-middle">
                <div className="flex items-center gap-2">
                  <div
                    className="
                  h-9 w-9 rounded-full
                  bg-gradient-to-br from-blue-500 to-indigo-600
                  text-white text-xs font-bold
                  flex items-center justify-center
                  shadow-md
                "
                  >
                    {meta.uploadedBy?.charAt(0)?.toUpperCase() || "S"}
                  </div>

                  <span className="text-sm font-medium text-slate-700">
                    {meta.uploadedBy || "System"}
                  </span>
                </div>
              </td>

              {/* ACTIONS */}

              <td className="px-5 py-4 text-right align-middle">
                {/* PMS-109: the row's "Open in new tab" arrow is gone, as QA
                    asked - the file and folder names are links now, so the
                    browser's right-click offers it, and the menu below still
                    has "Open in New Tab". (The arrow also opened files still
                    locked behind an invoice; the links do not.) */}
                <div className="inline-flex items-center gap-1">
                {!hideMenu && (
                  <Popover className="relative">
                    {({ open, close }) => (
                      <>
                        <PopoverButton
                          as="button"
                          className="
              h-10 w-10 rounded-xl
              hover:bg-white hover:shadow-md
              border border-transparent
              hover:border-slate-200
              transition-all duration-200
              flex items-center justify-center
              opacity-70 group-hover:opacity-100
            "
                          onClick={(e) => {
                            e.stopPropagation();
                            // Set the selected item when button is clicked
                            const isClientUploadedDocs =
                              item.name?.toLowerCase() ===
                              "client uploaded documents";
                            setSelectedItemForPopover({
                              ...item,
                              fullPath: fullPath,
                              isFile: item.type === "file",
                              isFolder: item.type === "folder",
                              isParent:
                                (!item.path.includes("/") &&
                                  item.type === "folder") ||
                                isClientUploadedDocs,
                            });
                          }}
                        >
                          <EllipsisVertical className="w-5 h-5 text-slate-500" />
                        </PopoverButton>

                        {/* Only render PopoverPanel when we have a selected item */}
                        {selectedItemForPopover && (
                          <PopoverPanel
                            transition
                            anchor="bottom end"
                            className="
                z-20 mt-2 w-56 origin-top-right 
                rounded-2xl bg-white 
                shadow-xl ring-1 ring-slate-900/5
                transition duration-200 ease-out
                data-closed:scale-95 data-closed:opacity-0
                data-enter:scale-100 data-enter:opacity-100
              "
                          >
                            {({ close: closePanel }) => (
                              <div className="p-1.5">
                                {getMenuItems(selectedItemForPopover).map(
                                  (menuItem, idx) =>
                                    menuItem.separator ? (
                                      <div
                                        key={`separator-${idx}`}
                                        className="my-1 border-t border-slate-100"
                                      />
                                    ) : (
                                      <button
                                        key={menuItem.name}
                                        disabled={menuItem.disabled}
                                        onClick={() => {
                                          handleMenuAction(menuItem.action);
                                          closePanel();
                                          close();
                                        }}
                                        className={`
                          flex w-full items-center gap-3 
                          rounded-xl px-3 py-2.5 text-sm
                          transition-all duration-150
                          ${
                            menuItem.disabled
                              ? "opacity-50 cursor-not-allowed text-slate-400"
                              : "hover:bg-slate-50 text-slate-700"
                          }
                        `}
                                      >
                                        <menuItem.icon
                                          className={`h-5 w-5 ${menuItem.color || "text-slate-500"} ${menuItem.disabled ? "opacity-50" : ""}`}
                                        />
                                        <span
                                          className={`font-medium ${menuItem.disabled ? "" : ""}`}
                                        >
                                          {menuItem.name}
                                        </span>
                                      </button>
                                    ),
                                )}
                              </div>
                            )}
                          </PopoverPanel>
                        )}
                      </>
                    )}
                  </Popover>
                )}
                </div>

                <TooltipProvider>
                  {allowDownload && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span>
                          <button
                            className={`
              h-10 w-10 rounded-xl
              border border-transparent
              transition-all duration-200
              flex items-center justify-center
              ${
                isDownloadRestricted
                  ? "cursor-not-allowed opacity-40"
                  : "hover:bg-white hover:shadow-md hover:border-slate-200 opacity-70 group-hover:opacity-100"
              }
            `}
                            disabled={isDownloadRestricted}
                            onClick={(e) => {
                              e.stopPropagation();

                              if (isDownloadRestricted) return;

                              handleRestrictedDownload(item);
                            }}
                          >
                            <DownloadIcon
                              className={`w-5 h-5 ${
                                isDownloadRestricted
                                  ? "text-slate-400"
                                  : "text-emerald-600"
                              }`}
                            />
                          </button>
                        </span>
                      </TooltipTrigger>

                      <TooltipContent>
                        <p>{downloadTooltip}</p>
                      </TooltipContent>
                    </Tooltip>
                  )}
                </TooltipProvider>
              </td>
            </tr>

            {/* CHILDREN */}
            {isFolder &&
              expandedFolders[fullPath] &&
              item.children &&
              item.children.length > 0 &&
              renderTableRows(
                item.children,
                level + 1,
                fullPath,
                insideRestricted,
              )}
          </React.Fragment>
        );
      });
    };

    // Auto refresh. Lives here, in the inner component, and only ever sets
    // the tree: any outer state change (setError, a toast) remounts this
    // component and wipes what the client has open. A failed refresh keeps
    // the tree as it is. Paused while anything is open or in progress.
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
        !menuAnchorEl &&
        !newFolderDrawerOpen &&
        !folderUploaDrawerOpen &&
        !renameDrawer &&
        !fileUploadDrawerOpen &&
        !moveDrawerOpen &&
        !bulkMoveDrawerOpen &&
        !bulkOperationLoading,
    });

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header - sticks below the fixed navbar (Dashboard offsets its
              content by pt-16) so Create Folder / Upload File / Upload Folder
              / Trash stay reachable while scrolling a long folder list */}
          <div className="sticky top-16 z-30 bg-white/95 backdrop-blur-xl border border-white/30 rounded-3xl shadow-xl p-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold text-slate-800 tracking-tight">
                  Document Management
                </h1>
                <p className="text-slate-500 mt-1 text-sm">
                  Manage folders, files, approvals, signatures and invoices
                </p>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <button
                  className="group h-12 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2"
                  onClick={() => {
                    setNewFolderDrawerOpen(true);
                    handleMenuClose();
                  }}
                >
                  <FolderIcon className="w-5 h-5 group-hover:rotate-3 transition-transform" />
                  <span>Create Folder</span>
                </button>

                <button
                  className="group h-12 px-4 rounded-2xl bg-white border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 shadow-sm hover:shadow-md transition-all duration-200 flex items-center justify-center gap-2"
                  onClick={() => setFileUploadDrawerOpen(true)}
                >
                  <UploadFileIcon className="w-5 h-5 text-blue-600" />
                  <span>Upload File</span>
                </button>

                <button
                  className="group h-12 px-4 rounded-2xl bg-white border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 shadow-sm hover:shadow-md transition-all duration-200 flex items-center justify-center gap-2"
                  onClick={() => setFolderUploaDrawerOpen(true)}
                >
                  <DriveFolderUploadIcon className="w-5 h-5 text-blue-600" />
                  <span>Upload Folder</span>
                </button>

                <button
                  className="group h-12 px-4 rounded-2xl bg-gradient-to-r from-red-500 to-red-600 text-white font-medium shadow-lg shadow-red-500/20 hover:shadow-red-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2"
                  onClick={handleTrashClick}
                >
                  <DeleteIcon className="w-5 h-5" />
                  <span>Trash</span>
                </button>
              </div>
            </div>
          </div>

          {/* Bulk Operations */}
          {selectedItems.size > 0 && (
            <div className="bg-white/80 backdrop-blur-xl border border-blue-100 rounded-3xl shadow-lg p-5">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-2xl bg-blue-100 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6 text-blue-600" />
                  </div>

                  <div>
                    <p className="font-semibold text-slate-800">
                      {selectedItems.size} item(s) selected
                    </p>
                    <p className="text-sm text-slate-500">
                      Perform bulk actions on selected documents
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    className="h-11 px-5 rounded-2xl bg-blue-600 text-white font-medium hover:bg-blue-700 transition-all flex items-center gap-2 shadow-md"
                    onClick={() => setBulkMoveDrawerOpen(true)}
                    disabled={bulkOperationLoading}
                  >
                    <DriveFileMoveIcon className="w-4 h-4" />
                    Move
                  </button>

                  <button
                    className="h-11 px-5 rounded-2xl bg-red-600 text-white font-medium hover:bg-red-700 transition-all flex items-center gap-2 shadow-md"
                    onClick={handleBulkTrash}
                    disabled={bulkOperationLoading}
                  >
                    <DeleteIcon className="w-4 h-4" />
                    Delete
                  </button>

                  <button
                    className="h-11 px-5 rounded-2xl bg-emerald-600 text-white font-medium hover:bg-emerald-700 transition-all flex items-center gap-2 shadow-md"
                    onClick={handleBulkDownload}
                    disabled={bulkOperationLoading}
                  >
                    <DownloadIcon className="w-4 h-4" />
                    Download
                  </button>

                  <button
                    className="h-11 px-5 rounded-2xl border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50 transition-all"
                    onClick={() => setSelectedItems(new Set())}
                    disabled={bulkOperationLoading}
                  >
                    Clear
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Folder Explorer */}
          <div className="bg-white/80 backdrop-blur-xl border border-white/30 rounded-3xl shadow-2xl overflow-hidden">
            {/* Explorer Header */}
            <div className="px-6 py-5 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <FolderOpenIcon className="w-6 h-6 text-blue-600" />
                    Folder Explorer
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Browse and manage your documents
                  </p>
                </div>

                <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-2xl bg-white border border-slate-200 shadow-sm">
                  <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
                  <span className="text-sm font-medium text-slate-600">
                    Synced
                  </span>
                </div>
              </div>
            </div>

            {folderTree && folderTree.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full border-separate border-spacing-0">
                  {/* Table Head */}
                  <thead className="sticky top-0 z-10 bg-white/90 backdrop-blur-md">
                    <tr>
                      <th className="w-[60px] px-5 py-4 text-left">
                        <input
                          type="checkbox"
                          checked={selectAll}
                          onChange={handleSelectAll}
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                      </th>

                      <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                        Name
                      </th>

                      <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                        Status
                      </th>

                      <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                        Uploaded
                      </th>

                      <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                        Uploaded By
                      </th>

                      <th className="px-5 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  {/* Table Body */}
                  <tbody className="divide-y divide-slate-100">
                    {renderTableRows(folderTree)}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-20 flex flex-col items-center justify-center text-center">
                <div className="h-24 w-24 rounded-full bg-slate-100 flex items-center justify-center mb-5">
                  <FolderOpenIcon className="w-12 h-12 text-slate-400" />
                </div>

                <h3 className="text-lg font-semibold text-slate-700">
                  Loading folder data...
                </h3>

                <p className="text-slate-500 mt-1">
                  Please wait while documents are being fetched
                </p>
              </div>
            )}
          </div>
        </div>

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
              className={`w-full bg-white/90 backdrop-blur-2xl shadow-2xl border border-white/30 overflow-hidden ${
                viewerMaximized
                  ? "max-w-none h-full rounded-none"
                  : "max-w-[92rem] rounded-3xl"
              }`}
            >
              <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200 bg-gradient-to-r from-white to-slate-50">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-2xl bg-yellow-100 flex items-center justify-center">
                    <Info className="w-5 h-5 text-yellow-600" />
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-800 text-lg truncate max-w-md">
                      {selectedDoc?.filename || "Document"}
                    </h3>

                    <p className="text-sm text-slate-500">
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
                    className="h-11 w-11 rounded-2xl hover:bg-slate-100 flex items-center justify-center transition-all"
                  >
                    {viewerMaximized ? (
                      <Minimize2 className="w-5 h-5 text-slate-600" />
                    ) : (
                      <Maximize2 className="w-5 h-5 text-slate-600" />
                    )}
                  </button>

                  <button
                    onClick={handleCloseViewer}
                    className="h-11 w-11 rounded-2xl hover:bg-slate-100 flex items-center justify-center transition-all"
                  >
                    <X className="w-5 h-5 text-slate-600" />
                  </button>
                </div>
              </div>

              <div
                className={`bg-slate-100 ${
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
                  <div className="h-full flex items-center justify-center text-slate-500">
                    No document selected
                  </div>
                )}
              </div>

              {selectedDoc && (
                <div className="flex justify-end gap-3 p-5 border-t border-slate-200 bg-white">
                  <button
                    className="h-12 px-6 rounded-2xl border border-red-200 text-red-600 hover:bg-red-50 font-medium transition-all"
                    onClick={handleCancelClick}
                  >
                    Disapprove
                  </button>

                  <button
                    className="h-12 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-lg transition-all"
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
          <div className="w-full max-w-lg bg-white/90 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/30 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-200">
              <h3 className="text-xl font-bold text-slate-800">
                Cancel Approval
              </h3>

              <p className="text-sm text-slate-500 mt-1">
                Please provide a reason for rejection
              </p>
            </div>

            <div className="p-6">
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Description
              </label>

              <textarea
                className="w-full min-h-[120px] rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all resize-none"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Enter rejection reason..."
              />
            </div>

            <div className="flex justify-end gap-3 px-6 py-5 border-t border-slate-200 bg-slate-50">
              <button
                className="h-11 px-5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium transition-all"
                onClick={() => setCancelDialogOpen(false)}
              >
                Close
              </button>

              <button
                className="h-11 px-5 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-medium transition-all disabled:opacity-50"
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
            <div className="w-full max-w-6xl bg-white/90 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/30 overflow-hidden">
       
              <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200 bg-gradient-to-r from-white to-slate-50">
                <div>
                  <h3 className="text-2xl font-bold text-slate-800">
                    Digital Signature
                  </h3>

                  <p className="text-sm text-slate-500 mt-1">
                    Complete your signature process securely
                  </p>
                </div>

                <button
                  onClick={handleCloseDialog}
                  className="h-11 w-11 rounded-2xl hover:bg-slate-100 flex items-center justify-center transition-all"
                >
                  <X className="w-5 h-5 text-slate-600" />
                </button>
              </div>

           
              <div className="h-[82vh] overflow-hidden bg-slate-100">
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
    <div className="w-full max-w-6xl bg-white/90 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/30 overflow-hidden flex flex-col max-h-[90vh]">
      {/* Header - fixed height */}
      <div className="flex-shrink-0 flex items-center justify-between px-6 py-5 border-b border-slate-200 bg-gradient-to-r from-white to-slate-50">
        <div>
          <h3 className="text-2xl font-bold text-slate-800">Digital Signature</h3>
          <p className="text-sm text-slate-500 mt-1">Complete your signature process securely</p>
        </div>
        <button
          onClick={handleCloseDialog}
          className="h-11 w-11 rounded-2xl hover:bg-slate-100 flex items-center justify-center transition-all"
        >
          <X className="w-5 h-5 text-slate-600" />
        </button>
      </div>

      {/* Content - scrollable */}
      <div className="flex-1 overflow-auto bg-slate-100 min-h-0">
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

                              alert(
                                "All signatures completed! Document has been fully executed.",
                              );
                            } else {
                              logger.log(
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
                          logger.error(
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
)}
        {/* ================= INVOICE DIALOG ================= */}
        {invoiceDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md p-4">
            <div className="w-full max-w-2xl bg-white/90 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/30 overflow-hidden">
              {/* Header */}
              <div className="px-6 py-5 border-b border-slate-200 bg-gradient-to-r from-white to-slate-50">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-slate-800">
                      Invoice Details
                    </h3>

                    <p className="text-sm text-slate-500 mt-1">
                      Review associated invoice information
                    </p>
                  </div>

                  <button
                    onClick={() => setInvoiceDialogOpen(false)}
                    className="h-11 w-11 rounded-2xl hover:bg-slate-100 flex items-center justify-center transition-all"
                  >
                    <X className="w-5 h-5 text-slate-600" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="p-6">
                {selectedInvoiceFile?.meta?.invoices?.length ? (
                  <div className="overflow-hidden rounded-2xl border border-slate-200">
                    <table className="w-full">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                            Invoice #
                          </th>

                          <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-500">
                            Description
                          </th>

                          <th className="px-4 py-3 text-right text-xs font-bold uppercase text-slate-500">
                            Amount
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {selectedInvoiceFile.meta.invoices.map((invoice) => (
                          <tr
                            key={invoice._id}
                            className="hover:bg-slate-50 transition-colors"
                          >
                            <td className="px-4 py-4 text-sm font-semibold text-slate-700">
                              {invoice.invoicenumber}
                            </td>

                            <td className="px-4 py-4 text-sm text-slate-600">
                              {invoice.description || "No description"}
                            </td>

                            <td className="px-4 py-4 text-sm font-bold text-right text-slate-800">
                              ${invoice.summary?.total?.toFixed(2) || "0.00"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-14 text-center">
                    <p className="text-slate-500">
                      No invoices available for this file.
                    </p>
                  </div>
                )}
              </div>

              {/* Footer */}
              {/* Payment happens here rather than on a separate page, so the
                  client never leaves the document they were opening. */}
              {payingInline && (
                <div className="max-h-[60vh] overflow-y-auto border-t border-slate-200 px-2 py-2">
                  <PayInvoice
                    invoices={selectedInvoiceFile?.meta?.invoices || []}
                    accountName={accountName}
                    onPaid={handlePaidInline}
                    onCancel={() => setPayingInline(false)}
                  />
                </div>
              )}

              <div className="flex justify-end gap-3 px-6 py-5 border-t border-slate-200 bg-slate-50">
                <button
                  className="h-11 px-5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium transition-all"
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
                      className="h-11 px-5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-medium transition-all shadow-lg"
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
          fetchFolderTree={fetchFolderTree}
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

  return (
    <div className="p-6">
      <FolderTreeView accountId={accountId} />
    </div>
  );
};

export default DocsFolderTree;


// DocsFolderTree.jsx
// import React, { useState } from "react";
// import FolderTreeView from "./FolderTreeView";

// const DocsFolderTree = () => {
//   const [accountId, setAccountId] = useState(
//     sessionStorage.getItem("accountId"),
//   );
//   console.log("acount id for the documentation", accountId);

//   return (
//     <div className="p-6">
//       <FolderTreeView accountId={accountId} />
//     </div>
//   );
// };

// export default DocsFolderTree;