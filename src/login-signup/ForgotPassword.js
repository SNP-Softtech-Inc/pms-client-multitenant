// import React, { useState } from "react";
// import { Link } from "react-router-dom";
// import { contactsAPI } from "../services/api"; // ✅ updated
// import {
//   Box,
//   Paper,
//   TextField,
//   Button,
//   Typography,
//   Alert,
//   CircularProgress,
//   Container,
// } from "@mui/material";

// const ForgotPassword = () => {
//   const [email, setEmail] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");
//   const [success, setSuccess] = useState("");

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setError("");
//     setSuccess("");
//     setLoading(true);

//     if (!email) {
//       setError("Please enter your email address");
//       setLoading(false);
//       return;
//     }

//     try {
//       // ✅ UPDATED: using contactsAPI
//       await contactsAPI.ContCtForgotPassword({ email });

//       setSuccess(
//         "Password reset instructions have been sent to your email."
//       );
//       setEmail("");
//     } catch (err) {
//       setError(
//         err.response?.data?.error ||
//           err.response?.data?.message ||
//           "Failed to send reset instructions. Please try again."
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <Container maxWidth="sm">
//       <Box
//         sx={{
//           mt: 8,
//           display: "flex",
//           flexDirection: "column",
//           alignItems: "center",
//         }}
//       >
//         <Paper elevation={3} sx={{ p: 4, width: "100%" }}>
//           <Typography variant="h4" align="center" gutterBottom>
//             Forgot Password
//           </Typography>

//           <Typography
//             variant="body1"
//             align="center"
//             sx={{ mb: 3, color: "text.secondary" }}
//           >
//             Enter your email address and we'll send you instructions to reset your password.
//           </Typography>

//           {error && (
//             <Alert severity="error" sx={{ mb: 2 }}>
//               {error}
//             </Alert>
//           )}

//           {success && (
//             <Alert severity="success" sx={{ mb: 2 }}>
//               {success}
//             </Alert>
//           )}

//           <form onSubmit={handleSubmit}>
//             <TextField
//               fullWidth
//               label="Email Address"
//               name="email"
//               type="email"
//               value={email}
//               onChange={(e) => setEmail(e.target.value)}
//               margin="normal"
//               required
//               disabled={loading}
//               autoComplete="email"
//             />

//             <Button
//               type="submit"
//               fullWidth
//               variant="contained"
//               sx={{ mt: 3, mb: 2 }}
//               disabled={loading}
//             >
//               {loading ? (
//                 <CircularProgress size={24} />
//               ) : (
//                 "Send Reset Instructions"
//               )}
//             </Button>

//             <Box textAlign="center">
//               <Link to="/client/login" style={{ textDecoration: "none" }}>
//                 <Button>Back to Login</Button>
//               </Link>
//             </Box>
//           </form>
//         </Paper>
//       </Box>
//     </Container>
//   );
// };

// export default ForgotPassword;

import React, { useState } from "react";
import { Link } from "react-router-dom";
import { contactsAPI } from "../services/api";
import {
  Mail,
  ArrowLeft,
  Send,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";
import AuthShell, { AuthAlert, AuthHeading, IconInput, Spinner } from "./AuthShell";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    if (!email) {
      setError("Please enter your email address");
      setLoading(false);
      return;
    }

    try {
      await contactsAPI.ContCtForgotPassword({ email });

      setSuccess(
        "Password reset instructions have been sent to your email."
      );
      setEmail("");
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Failed to send reset instructions. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Look follows the new client design (sign-in screens). The request above is unchanged.
  return (
    <AuthShell mobileIntro="Reset your password in a few steps.">
      {/* Header */}
      <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/15">
        <Mail className="h-6 w-6" aria-hidden="true" />
      </span>
      <AuthHeading title="Forgot Password">
        Enter your email address and we'll send you instructions to reset your password.
      </AuthHeading>

      {/* Error Alert */}
      {error && <AuthAlert>{error}</AuthAlert>}

      {/* Success Alert */}
      {success && <AuthAlert tone="success">{success}</AuthAlert>}

      {/* Forgot Password Form */}
      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        {/* Email Field */}
        <div className="space-y-2">
          <Label htmlFor="forgot-email">Email Address</Label>
          <IconInput
            id="forgot-email"
            icon={Mail}
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>

        {/* Submit Button */}
        <Button type="submit" size="lg" disabled={loading} className="w-full">
          {loading ? (
            <>
              <Spinner />
              <span>Sending...</span>
            </>
          ) : (
            <>
              <Send />
              <span>Send Reset Instructions</span>
            </>
          )}
        </Button>

        {/* Back to Login Link */}
        <div className="pt-2 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Login</span>
          </Link>
        </div>
      </form>
    </AuthShell>
  );
};

export default ForgotPassword;
