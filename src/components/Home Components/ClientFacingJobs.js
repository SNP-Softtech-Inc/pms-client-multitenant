import React, { useEffect, useState } from "react";
import { Briefcase } from "lucide-react";
import { jobAPI } from "../../services/api";
import { useAutoRefresh } from "../../hooks/useAutoRefresh";
import logger from "../../lib/logger";
import { Skeleton } from "../ui/skeleton";
import { HomeSection, HOME_TONES } from "../home/HomeSection";

const ClientFacingJobs = ({ accountId }) => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  // silent: an auto refresh keeps the cards on screen instead of the skeleton.
  const fetchJobs = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);

      const res = await jobAPI.getJobsByAccount(accountId, true);

      const visibleJobs =
        res?.data?.jobList?.filter(
          (job) => job.visibilityForClient === true
        ) || [];

      setJobs(visibleJobs);
      logger.log("Fetched client-facing jobs:", visibleJobs);
    } catch (error) {
      logger.error("Error fetching jobs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (accountId) fetchJobs();
  }, [accountId]);

  useAutoRefresh(() => fetchJobs({ silent: true }), { enabled: Boolean(accountId) });

  if (!loading && jobs.length === 0) return null;

  return (
    // New client design: a section card like the other Home categories.
    <HomeSection
      id="work"
      icon={Briefcase}
      tone={HOME_TONES.work}
      title="Work in Progress"
      className="flex-none"
      subtitle={loading ? "Loading…" : `${jobs.length} ${jobs.length === 1 ? "job" : "jobs"} underway`}
    >
     <div className="p-4 sm:p-5">
      {/* Loading */}
      {loading ? (
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36 rounded-lg" />
          ))}
        </div>
      ) : (
        // <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 auto-rows-fr">
        //   {jobs.map((job) => {
        //     const status = job?.ClientFacingStatus;

        //     return (
        //       <div
        //         key={job.id}
        //         className="group relative rounded-xl border bg-white p-4 shadow-sm 
        //                    hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200
        //                    flex flex-col justify-between min-h-[170px]"
        //       >
        //         {/* Status Row */}
        //         <div className="flex items-center justify-between mb-2">
        //           <div className="flex items-center gap-2">
        //             <span
        //               className="h-2 w-2 rounded-full"
        //               style={{
        //                 backgroundColor:
        //                   status?.statusColor || "#cbd5e1",
        //               }}
        //             />
        //             <span className="text-[11px] text-muted-foreground font-medium">
        //               {status?.statusName || "No Status"}
        //             </span>
        //           </div>

                 
        //         </div>

        //         {/* Title */}
        //         <h4 className="text-sm font-semibold text-gray-900 line-clamp-2 leading-snug mb-2 group-hover:text-primary transition-colors">
        //           {job.jobnameforclient || job.Name}
        //         </h4>

        //         {/* Description */}
        //         <div
        //           className="text-xs text-muted-foreground line-clamp-3 leading-relaxed"
        //           dangerouslySetInnerHTML={{
        //             __html: job.Description || "",
        //           }}
        //         />

           
                
        //       </div>
        //     );
        //   })}
        // </div>
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3">
  {jobs.map((job) => {
    const status = job?.ClientFacingStatus;

    return (
      <div
        key={job.id}
        className="flex min-w-0 flex-col rounded-lg border bg-card p-4 shadow-xs"
      >
        {/* Header: Status */}
        <div className="mb-2.5 flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{
                backgroundColor: status?.statusColor || "#cbd5e1",
              }}
              aria-hidden="true"
            />
            <span className="text-xs font-medium text-muted-foreground">
              {status?.statusName || "No Status"}
            </span>
        </div>

        {/* Title */}
      <h3
  className="text-[0.9375rem] font-semibold leading-snug text-foreground whitespace-normal break-words"
>
  {job.jobnameforclient?.trim()
  ? job.jobnameforclient
  : job.Name}
</h3>

        {/* Description */}
       <div
  className="mt-1.5 text-sm text-muted-foreground leading-relaxed
             max-w-none
             [&_p]:mb-2 [&_p:last-child]:mb-0 whitespace-normal break-words"
  dangerouslySetInnerHTML={{
    __html: job.Description || "<p>No description available</p>",
  }}
/>

        {/* Footer subtle gradient (optional polish) */}
        {/* <div className="mt-3 pt-2 border-t border-gray-100 flex items-center justify-between">
          <span className="text-[10px] text-gray-400">
            Job ID: {job.id?.slice?.(-6)}
          </span>
        </div> */}
      </div>
    );
  })}
</div>
      )}
     </div>
    </HomeSection>
  );
};

export default ClientFacingJobs;