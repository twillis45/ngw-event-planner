-- 4 — READ-ONLY. Right after 2: both jobs listed, active, with the schedules
-- below. After 04:15 UTC the next night: each has a run that 'succeeded'.
select jobname, schedule, command, username, active
  from cron.job
 where jobname in ('purge-rsvps', 'purge-guest-activity')
 order by jobname;

select j.jobname, d.status, d.start_time, d.end_time, d.return_message
  from cron.job_run_details d
  join cron.job j on j.jobid = d.jobid
 where j.jobname in ('purge-rsvps', 'purge-guest-activity')
 order by d.start_time desc
 limit 10;
