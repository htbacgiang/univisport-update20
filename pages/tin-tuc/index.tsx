import type { GetServerSideProps } from "next";
import HubPage, { HubPageProps } from "../../components/hub/HubPage";
import { getHubPageProps } from "../../lib/hubPageProps";
import { getHub } from "../../lib/hubs";

// /tin-tuc — Tin tức & hoạt động Đồng Phục Univi (dự án khách hàng, sự kiện). Không liên quan /feedback.
export default function TinTucPage(props: HubPageProps) {
  return <HubPage {...props} />;
}

export const getServerSideProps: GetServerSideProps = async (ctx) => {
  const hub = getHub("tin-tuc");
  if (!hub || !hub.enabled) return { notFound: true };
  return getHubPageProps(hub, ctx) as any;
};
