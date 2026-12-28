import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/captions.css";
import "yet-another-react-lightbox/plugins/counter.css";

import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import Lightbox from "yet-another-react-lightbox";
import Captions from "yet-another-react-lightbox/plugins/captions";
import Counter from "yet-another-react-lightbox/plugins/counter";
import Zoom from "yet-another-react-lightbox/plugins/zoom";

export type ViewerImage = { src: string; alt: string };

const labels = {
  Lightbox: "画像の拡大表示",
  Close: "画像を閉じる",
  Previous: "前の画像",
  Next: "次の画像",
  "Zoom in": "拡大",
  "Zoom out": "縮小",
};

type Viewing = { images: ViewerImage[]; index: number };

export function useImageViewer() {
  const location = useLocation();
  const navigate = useNavigate();
  const [viewing, setViewing] = useState<Viewing & { id: string }>();

  const openViewer = (images: ViewerImage[], index = 0) => {
    const id = crypto.randomUUID();
    setViewing({ id, images, index });
    void navigate(location, {
      state: { imageViewerId: id },
      preventScrollReset: true,
    });
  };

  return {
    viewing:
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      viewing && location.state?.imageViewerId === viewing.id
        ? viewing
        : undefined,
    openViewer,
  };
}

export function ImageViewer({ images, index: initialIndex }: Viewing) {
  const navigate = useNavigate();
  const [index, setIndex] = useState(initialIndex);
  const closingRef = useRef(false);
  const single = images.length === 1;

  const close = () => {
    if (closingRef.current) return;
    closingRef.current = true;
    void navigate(-1);
  };

  return (
    <Lightbox
      open
      index={index}
      close={close}
      on={{ view: ({ index }) => setIndex(index) }}
      slides={images.map((image) => ({
        src: image.src,
        alt: image.alt,
        description: image.alt,
      }))}
      plugins={single ? [Captions, Zoom] : [Captions, Counter, Zoom]}
      labels={labels}
      carousel={{ finite: true }}
      zoom={{ maxZoomPixelRatio: 3 }}
      controller={{ closeOnBackdropClick: true }}
      styles={{ container: { backgroundColor: "rgb(0 0 0 / 0.7)" } }}
      captions={{ descriptionTextAlign: "center" }}
      render={{
        buttonPrev: single ? () => null : undefined,
        buttonNext: single ? () => null : undefined,
      }}
    />
  );
}
