import { useCallback, useState } from "react";
import { Maximize2 } from "lucide-react";
import { CampaignImage, CampaignLightbox } from "../foundation/CampaignShowcase";
import { campaignSize, getCampaignAsset } from "../foundation/campaignMedia";

/**
 * A campaign poster or paper form, shown whole with its name under it; pressing
 * it opens it full size. Nothing is laid over the picture.
 */
export function Poster({ id, sizes, name }: { id: string; sizes: string; name?: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const asset = getCampaignAsset(id);
  const size = campaignSize(asset.file);
  const title = name ?? asset.titleVi;
  return (
    <div className="ui-poster">
      <button type="button" aria-label={`Xem lớn: ${title}`} onClick={() => setOpen(true)}>
        <span style={size ? { aspectRatio: `${size.width} / ${size.height}` } : undefined}>
          <CampaignImage asset={asset} sizes={sizes} />
        </span>
        <span aria-hidden="true">
          <Maximize2 size={18} />
          {title}
        </span>
      </button>
      {open && <CampaignLightbox items={[asset]} index={0} onClose={close} onIndex={() => {}} />}
    </div>
  );
}
