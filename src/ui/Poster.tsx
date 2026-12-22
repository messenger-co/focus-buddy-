import { useCallback, useState } from "react";
import { Maximize2 } from "lucide-react";
import { CampaignImage, CampaignLightbox } from "../foundation/CampaignShowcase";
import { campaignSize, getCampaignAsset } from "../foundation/campaignMedia";

/**
 * A campaign poster or paper form, shown whole with its name under it; pressing
 * it opens it full size. Nothing is laid over the picture. A poster that
 * belongs to a set can be paged through once it is open.
 */
export function Poster({ id, sizes, name, among }: { id: string; sizes: string; name?: string; among?: string[] }) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const close = useCallback(() => setOpen(false), []);
  const set = among?.length ? among : [id];
  const asset = getCampaignAsset(id);
  const size = campaignSize(asset.file);
  const title = name ?? asset.titleVi;
  return (
    <div className="ui-poster">
      <button
        type="button"
        aria-label={`Xem lớn: ${title}`}
        onClick={() => {
          setAt(Math.max(0, set.indexOf(id)));
          setOpen(true);
        }}
      >
        <span style={size ? { aspectRatio: `${size.width} / ${size.height}` } : undefined}>
          <CampaignImage asset={asset} sizes={sizes} />
        </span>
        <span aria-hidden="true">
          <Maximize2 size={18} />
          {title}
        </span>
      </button>
      {open && <CampaignLightbox items={set.map(getCampaignAsset)} index={at} onClose={close} onIndex={setAt} />}
    </div>
  );
}
