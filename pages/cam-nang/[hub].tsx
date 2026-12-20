import type { GetServerSideProps } from "next";
import HubPage, { HubPageProps } from "../../components/hub/HubPage";
import { getHubPageProps } from "../../lib/hubPageProps";
import { getHubBySubSlug } from "../../lib/hubs";

// /cam-nang/<hub> — hub bộ môn / cẩm nang con. Slug không có trong lib/hubs.js hoặc enabled: false → 404.
export default function CamNangHubPage(props: HubPageProps) {
  return <HubPage {...props} />;
}

export const getServerSideProps: GetServerSideProps<any, { hub: string }> = async (ctx) => {
  const hub = getHubBySubSlug(String(ctx.params?.hub || ""));
  if (!hub) return { notFound: true };
  return getHubPageProps(hub, ctx) as any;
};
