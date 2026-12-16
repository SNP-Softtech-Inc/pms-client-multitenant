// import React, { useEffect, useState, useContext } from 'react';
// import { 
//   Container,
//   Card,
//   CardContent,
//   Typography,
//   Divider,
//   Box,
//   CircularProgress
// } from '@mui/material';
// import ProfilePictureUpload from './ProfilePictureUpload';
// import axios from 'axios';
// import { LoginContext } from '../context/Context';
// import { accountsAPI } from '../services/api';
// const UserProfile = () => {
//   const [selectedAccount, setSelectedAccount] = useState(sessionStorage.getItem("accountId"));
//   const [accountInfo, setAccountInfo] = useState(null);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState(null);
//  const email = sessionStorage.getItem("email");
//   const fetchAccountInfo = async (accountIdToFetch) => {
//   try {
//     setLoading(true);

//     const res = await accountsAPI.getAccountById(accountIdToFetch);

//     setAccountInfo(res.data);
//     setError(null);
//   } catch (err) {
//     console.error("Error fetching account information:", err);
//     setError("Failed to fetch account information");
//   } finally {
//     setLoading(false);
//   }
// };

//   useEffect(() => {
//     if (selectedAccount) {
//       fetchAccountInfo(selectedAccount);
//     }
//   }, [selectedAccount]);

//   const handleUploadSuccess = (newImageUrl) => {
//     setAccountInfo((prev) => ({
//       ...prev,
//       profilePicture: newImageUrl
//     }));
//     fetchAccountInfo(selectedAccount);
//   };

//   const formatDate = (dateString) => {
//     if (!dateString) return "";
//     const date = new Date(dateString);
//     return date.toLocaleDateString();
//   };

//   if (loading) return <CircularProgress />;
//   if (error) return <Typography color="error">{error}</Typography>;
//   if (!accountInfo) return null;

//   return (
//     <Container maxWidth="md" sx={{ my: 4 }}>
//       <Card>
//         <CardContent>
//           <Typography variant="h4" gutterBottom>
//             Account Profile
//           </Typography>
//           <Divider sx={{ my: 2 }} />

//           <Box sx={{ 
//             display: 'flex', 
//             flexDirection: { xs: 'column', md: 'row' },
//             gap: 4,
//             alignItems: 'center'
//           }}>
//             <Box sx={{ flex: 1 }}>
//               <ProfilePictureUpload 
//                 accountId={selectedAccount}
//                 currentImage={accountInfo.profilePicture}
//                 onUploadSuccess={handleUploadSuccess}
//               />
//             </Box>

//             <Box sx={{ flex: 2 }}>
//               <Typography variant="h6" gutterBottom color='primary.main'>
//                 {accountInfo.accountName || "No Name"}
//               </Typography>
//               <Typography variant="body1" color="text.secondary" gutterBottom>
//                 <strong>Email:</strong> {email || "N/A"}
//               </Typography>
//               <Typography variant="body1" color="text.secondary" gutterBottom>
//                 <strong>Client Type:</strong> {accountInfo.clientType || "N/A"}
//               </Typography>
//               <Typography variant="body1" color="text.secondary" gutterBottom>
//                 <strong>Member Since:</strong> {formatDate(accountInfo.createdAt)}
//               </Typography>
//             </Box>
//           </Box>
//         </CardContent>
//       </Card>
//     </Container>
//   );
// };

// export default UserProfile;


import { formatUSDate } from "../lib/usDate";
import React, { useEffect, useState } from 'react';
import ProfilePictureUpload from './ProfilePictureUpload';
import { Loader2, User, Building2, Pencil, Save, X } from 'lucide-react';
import { accountsAPI, contactsAPI } from '../services/api';
import { useToast } from '../hooks/useToast';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import logger from "../lib/logger";
import { PageHeader, SectionHeading, LoadingNote } from "../components/page";
import { Skeleton } from "../components/ui/skeleton";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";

const UserProfile = () => {
  const [selectedAccount] = useState(sessionStorage.getItem("accountId"));
  const [accountInfo, setAccountInfo] = useState(null);
  const [contact, setContact] = useState(null);
  // True from the start when there is an account, so the first paint is the
  // page's skeleton rather than a blank page.
  const [loading, setLoading] = useState(Boolean(selectedAccount));
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState({
    firstName: "",
    middleName: "",
    lastName: "",
    phone: "",
  });

  const toast = useToast();
  const email = sessionStorage.getItem("email");

  // The signed-in person is a *contact*, not the account - login stores
  // their id/name on sessionStorage.user (see context/Context.js).
  const storedUser = (() => {
    try {
      return JSON.parse(sessionStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  })();

  // silent (auto refresh): the full-page spinner would unmount the photo
  // upload, losing a picked image; and a failure keeps the page as it is.
  const fetchAccountInfo = async (accountIdToFetch, { silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);

      const res = await accountsAPI.getAccountById(accountIdToFetch);

      setAccountInfo(res.data);
      setError(null);
    } catch (err) {
      logger.error("Error fetching account information:", err);
      if (!silent) setError("Failed to fetch account information");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const fetchContact = async (contactId) => {
    try {
      const res = await contactsAPI.getContactById(contactId);
      // getContactById answers { success, data: contact }. Reading .contact
      // missed it and fell through to res.data, so the whole envelope was
      // stored as the contact - every field came out undefined. The page
      // then fell back to the name cached at login and showed middle name
      // and phone as blank, which is why saving looked like it did nothing:
      // the write succeeded, the re-read just never surfaced it.
      const data = res?.data?.data || res?.data?.contact || res?.data || null;
      setContact(data);
    } catch (err) {
      // The account panel is still useful without this, so don't fail the page
      logger.error("Error fetching contact details:", err);
    }
  };

  useEffect(() => {
    if (selectedAccount) {
      fetchAccountInfo(selectedAccount);
    }
    if (storedUser?.id) {
      fetchContact(storedUser.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAccount]);

  // Paused while the profile is being edited or saved.
  useAutoRefresh(
    () =>
      Promise.all([
        selectedAccount && fetchAccountInfo(selectedAccount, { silent: true }),
        storedUser?.id && fetchContact(storedUser.id),
      ]),
    { enabled: !isEditing && !isSaving },
  );

  const handleUploadSuccess = (newImageUrl) => {
    setAccountInfo((prev) => ({
      ...prev,
      profilePicture: newImageUrl
    }));
    fetchAccountInfo(selectedAccount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return formatUSDate(date);
  };

  const startEditing = () => {
    setForm({
      firstName: contact?.firstName || storedUser?.firstName || "",
      middleName: contact?.middleName || "",
      lastName: contact?.lastName || storedUser?.lastName || "",
      phone: contact?.phoneNumbers?.[0] || "",
    });
    setIsEditing(true);
  };

  const handleSaveProfile = async () => {
    if (!storedUser?.id) return;

    try {
      setIsSaving(true);

      const payload = {
        firstName: form.firstName,
        middleName: form.middleName,
        lastName: form.lastName,
        phoneNumbers: form.phone ? [form.phone] : [],
      };

      await contactsAPI.updateContactWithoutPassword(storedUser.id, payload);
      await fetchContact(storedUser.id);

      // keep the cached name in sync so the rest of the portal matches
      sessionStorage.setItem(
        "user",
        JSON.stringify({
          ...storedUser,
          firstName: form.firstName,
          lastName: form.lastName,
        }),
      );

      toast.success("Profile updated successfully");
      setIsEditing(false);
    } catch (err) {
      logger.error("Error updating profile:", err);
      toast.error("Could not update your profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const fullName =
    [contact?.firstName || storedUser?.firstName, contact?.lastName || storedUser?.lastName]
      .filter(Boolean)
      .join(" ") || "—";

  // The page's own shape, greyed: title, profile banner, two panels.
  if (loading) {
    const fieldRows = (n) =>
      Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-4 w-32" />
        </div>
      ));
    const skeletonPanel = (rows) => (
      <div className="flex flex-col gap-5 rounded-xl border bg-card p-5 shadow-card sm:p-6" aria-hidden="true">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-3.5 w-56" />
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">{fieldRows(rows)}</div>
      </div>
    );
    return (
      <div className="w-full min-h-screen bg-background text-foreground">
        <div className="page-container py-6 sm:py-8 flex flex-col gap-6">
          <PageHeader
            title="Account Settings"
            description="Your personal details and the account your firm manages for you."
          />
          <LoadingNote label="Loading your settings" />
          <div className="flex items-center gap-4 rounded-xl border bg-card p-5 shadow-card sm:p-6" aria-hidden="true">
            <Skeleton className="h-20 w-20 flex-none rounded-full" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-60 max-w-full" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {skeletonPanel(5)}
            {skeletonPanel(6)}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-md mt-8 rounded-lg border border-destructive/40 bg-destructive/10 px-5 py-4 text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (!accountInfo) return null;

  // return (
  //   <div className="w-full max-w-2xl mx-auto p-4">
  //     <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
  //       {/* Card header */}
  //       <div className="flex items-center gap-2 px-6 py-4 border-b border-border bg-muted/40">
  //         <User size={18} className="text-primary shrink-0" />
  //         <h1 className="text-lg font-semibold text-foreground">Account Profile</h1>
  //       </div>

  //       {/* Card body */}
  //       <div className="p-6">
  //         <div className="flex flex-col md:flex-row gap-8 items-center md:items-start">
  //           {/* Avatar column */}
  //           <div className="shrink-0">
  //             <ProfilePictureUpload
  //               accountId={selectedAccount}
  //               currentImage={accountInfo.profilePicture}
  //               onUploadSuccess={handleUploadSuccess}
  //             />
  //           </div>

  //           {/* Info column */}
  //           <div className="flex-1 space-y-3 w-full">
  //             <h2 className="text-xl font-bold text-primary">
  //               {accountInfo.accountName || 'No Name'}
  //             </h2>
  //             <hr className="border-border" />
  //             <div className="space-y-2 text-sm">
  //               <div className="flex gap-2">
  //                 <span className="font-semibold text-foreground min-w-[110px]">Email</span>
  //                 <span className="text-muted-foreground">{email || 'N/A'}</span>
  //               </div>
  //               <div className="flex gap-2">
  //                 <span className="font-semibold text-foreground min-w-[110px]">Client Type</span>
  //                 <span className="text-muted-foreground">{accountInfo.clientType || 'N/A'}</span>
  //               </div>
  //               <div className="flex gap-2">
  //                 <span className="font-semibold text-foreground min-w-[110px]">Member Since</span>
  //                 <span className="text-muted-foreground">{formatDate(accountInfo.createdAt)}</span>
  //               </div>
  //             </div>
  //           </div>
  //         </div>
  //       </div>
  //     </div>
  //   </div>
  // );\\

  // New client design (pms-client-design Settings): page title, profile
  // banner, then titled panels. Same fields, same Edit / Cancel / Save.
  const Field = ({ label, value }) => (
    <div className="flex flex-col gap-1">
      <span className="text-sm font-medium text-muted-foreground">
        {label}
      </span>
      <span className="text-[0.9375rem] text-foreground break-words">
        {value || "—"}
      </span>
    </div>
  );

  const panel = "flex flex-col gap-5 rounded-xl border bg-card p-5 shadow-card sm:p-6";

  return (
    <div className="w-full min-h-screen bg-background text-foreground">
      <div className="page-container py-6 sm:py-8 flex flex-col gap-6">
        <PageHeader
          title="Account Settings"
          description="Your personal details and the account your firm manages for you."
        />

        {/* Profile banner */}
        <section className="relative flex flex-wrap items-center gap-4 overflow-hidden rounded-xl border bg-card p-5 shadow-card sm:p-6">
          <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-r from-primary/10 via-violet-500/10 to-transparent" aria-hidden="true" />
          <div className="relative shrink-0">
            <ProfilePictureUpload
              accountId={selectedAccount}
              currentImage={accountInfo.profilePicture}
              onUploadSuccess={handleUploadSuccess}
            />
          </div>
          <div className="relative min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-lg font-semibold">{fullName}</span>
              <Badge variant="success" dot>
                Signed in
              </Badge>
            </div>
            <p className="truncate text-sm text-muted-foreground" title={email || ""}>
              {email || "—"}{accountInfo.accountName ? ` · ${accountInfo.accountName}` : ""}
            </p>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-start">
          {/* ============ PERSONAL DETAILS (editable) ============ */}
          <section className={panel}>
            <SectionHeading
              title={
                <span className="flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" aria-hidden="true" />
                  Personal Details
                </span>
              }
              description="How your tax team reaches you."
              action={
                !isEditing ? (
                  <Button type="button" variant="outline" size="sm" onClick={startEditing}>
                    <Pencil />
                    Edit Profile
                  </Button>
                ) : (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsEditing(false)}
                      disabled={isSaving}
                    >
                      <X />
                      Cancel
                    </Button>
                    <Button type="button" size="sm" onClick={handleSaveProfile} disabled={isSaving}>
                      {isSaving ? <Loader2 className="animate-spin" /> : <Save />}
                      Save
                    </Button>
                  </div>
                )
              }
            />

            {!isEditing ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="First Name" value={contact?.firstName || storedUser?.firstName} />
                <Field label="Middle Name" value={contact?.middleName} />
                <Field label="Last Name" value={contact?.lastName || storedUser?.lastName} />
                <Field label="Phone" value={contact?.phoneNumbers?.[0]} />
                <div className="sm:col-span-2">
                  <Field label="Email" value={email} />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  { key: "firstName", label: "First Name" },
                  { key: "middleName", label: "Middle Name" },
                  { key: "lastName", label: "Last Name" },
                  { key: "phone", label: "Phone" },
                ].map((field) => (
                  <div key={field.key} className="space-y-2">
                    <Label htmlFor={`profile-${field.key}`}>
                      {field.label}
                    </Label>
                    <Input
                      id={`profile-${field.key}`}
                      type="text"
                      value={form[field.key]}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                    />
                  </div>
                ))}

                {/* Email is the login identity - changing it is a firm action */}
                <div className="sm:col-span-2">
                  <Field label="Email (contact your firm to change)" value={email} />
                </div>
              </div>
            )}
          </section>

          {/* ============ ACCOUNT DETAILS (read-only) ============ */}
          <section className={panel}>
            <SectionHeading
              title={
                <span className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
                  Account Details
                </span>
              }
              description="These details are maintained by your tax team. Contact them if anything here needs updating."
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Account Name" value={accountInfo.accountName} />
              </div>
              <Field label="Client Type" value={accountInfo.clientType} />
              <Field label="Company" value={accountInfo.companyName} />
              <Field label="Member Since" value={formatDate(accountInfo.createdAt)} />
              <Field label="Country" value={accountInfo.country?.name} />
              <div className="sm:col-span-2">
                <Field
                  label="Address"
                  value={[
                    accountInfo.streetAddress,
                    accountInfo.city,
                    accountInfo.state,
                    accountInfo.postalCode,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
