import type { GetServerSideProps } from "next";
import HubPage, { HubPageProps } from "../../components/hub/HubPage";
import { getHubPageProps } from "../../lib/hubPageProps";
import { getHub } from "../../lib/hubs";

// /cam-nang — hub chính "Cẩm nang đồng phục thể thao" (cấu hình: lib/hubs.js).
export default function CamNangPage(props: HubPageProps) {
  return <HubPage {...props} />;
}

export const getServerSideProps: GetServerSideProps = async (ctx) => {
  const hub = getHub("cam-nang");
  if (!hub || !hub.enabled) return { notFound: true };
  return getHubPageProps(hub, ctx) as any;
};
