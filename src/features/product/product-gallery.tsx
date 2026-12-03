import { useRef, useState } from "react";
import { ScrollView, useWindowDimensions, View, type ScrollViewInstance } from "react-native";

import { ProductImage } from "@/components/product-image";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { useTheme } from "@/theme/use-theme";

const GALLERY_HEIGHT = 272;

const PHOTO_COUNT = 4;

const PHOTOS = Array.from({ length: PHOTO_COUNT }, (_, index) => index);

const DOT = 6;

const photoLabel = (index: number) => `PRODUCT PHOTO · ${index + 1} / ${PHOTO_COUNT}`;

export function ProductGallery({ imageUrl }: { imageUrl?: string }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);

  const showPage = (next: number) => {
    const target = Math.min(PHOTO_COUNT - 1, Math.max(0, next));
    scrollRef.current?.scrollTo({ x: target * width, animated: !reducedMotion });
    setPage(target);
  };

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Product photos"
      accessibilityValue={{ text: `${page + 1} of ${PHOTO_COUNT}` }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(event) => showPage(page + (event.nativeEvent.actionName === "increment" ? 1 : -1))}
      style={{ height: GALLERY_HEIGHT }}
    >
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) => setPage(Math.round(event.nativeEvent.contentOffset.x / width))}
      >
        {PHOTOS.map((index) => (
          <ProductImage
            key={index}
            imageUrl={index === 0 ? imageUrl : undefined}
            width={width}
            height={GALLERY_HEIGHT}
            radius={0}
            label={photoLabel(index)}
          />
        ))}
      </ScrollView>
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: theme.space[3],
          flexDirection: "row",
          justifyContent: "center",
          gap: theme.space[1.5],
          pointerEvents: "none",
        }}
      >
        {PHOTOS.map((index) => (
          <View
            key={index}
            style={{
              width: DOT,
              height: DOT,
              borderRadius: DOT / 2,
              backgroundColor: index === page ? theme.c.ink : theme.c.line4,
            }}
          />
        ))}
      </View>
    </View>
  );
}
