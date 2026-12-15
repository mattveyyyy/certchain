import type { ResultTone } from "~~/utils/certchain/results";

const toneClass: Record<ResultTone | "info", string> = {
  success: "alert-success",
  warning: "alert-warning",
  error: "alert-error",
  neutral: "alert",
  info: "alert-info",
};

export const StatusBanner = ({
  tone,
  title,
  detail,
}: {
  tone: ResultTone | "info";
  title: string;
  detail?: string;
}) => {
  return (
    <div role="status" className={`alert ${toneClass[tone]} items-start shadow-sm`}>
      <div>
        <p className="m-0 font-semibold">{title}</p>
        {detail ? <p className="m-0 mt-1 text-sm break-all">{detail}</p> : null}
      </div>
    </div>
  );
};
