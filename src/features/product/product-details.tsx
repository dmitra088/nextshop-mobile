import { Stack } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Platform, ScrollView, View, type ScrollViewInstance } from "react-native";

import { Accordion } from "@/components/accordion";
import { Rating } from "@/components/rating";
import { Screen } from "@/components/screen";
import { Text } from "@/components/text";
import { useTaxonomyTrail } from "@/data/queries/catalog";
import { availability, defaultColour, hasColourChoice } from "@/domain/product";
import type { Product } from "@/domain/types";
import { useOpenRoute } from "@/hooks/use-open-route";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { useRequireAccount } from "@/hooks/use-require-account";
import { useToastOffset } from "@/hooks/use-toast-offset";
import { useRecent } from "@/store/recent";
import { useTheme } from "@/theme/use-theme";

import { BUY_BAR_HEIGHT, BuyBar } from "./buy-bar";
import { ProductGallery } from "./product-gallery";
import { ProductHeaderActions } from "./product-header-actions";
import {
  Breadcrumb,
  ColourPicker,
  DeliveryCard,
  deliveryEta,
  PriceRow,
  SoldBy,
  UnavailableNotice,
} from "./product-info";
import {
  OverviewPanel,
  PRODUCT_SECTIONS,
  ReviewsPanel,
  sectionTitle,
  ShippingPanel,
  SpecificationsPanel,
  type ProductSection,
} from "./product-sections";

type Measurements = {
  group?: number;
  content?: number;
  viewport?: number;
  sections: Partial<Record<ProductSection, number>>;
};

type ProductDetailsProps = { product: Product; initialSection?: ProductSection };

export function ProductDetails({ product, initialSection }: ProductDetailsProps) {
  const theme = useTheme();
  const headerHeight = useHeaderHeight();
  const reducedMotion = useReducedMotion();
  const openRoute = useOpenRoute();
  const requireAccount = useRequireAccount();
  const addViewed = useRecent((state) => state.addViewed);
  const resolved = useTaxonomyTrail(product.path).data;
  const trail = resolved?.trail ?? [];
  const labels = trail.map((node) => node.label);
  const [colour, setColour] = useState(() => defaultColour(product));
  const [openSections, setOpenSections] = useState<readonly ProductSection[]>([initialSection ?? "overview"]);
  const [eta] = useState(() => deliveryEta());
  const scrollRef = useRef<ScrollViewInstance>(null);
  const measurements = useRef<Measurements>({ sections: {} });
  const pendingSection = useRef<ProductSection | undefined>(initialSection);
  const status = availability(product);
  const archived = status.kind === "archived";

  useToastOffset(archived ? 0 : BUY_BAR_HEIGHT);

  useEffect(() => {
    addViewed(product.id);
  }, [addViewed, product.id]);

  const scrollToSection = (section: ProductSection) => {
    const { group, content, viewport, sections } = measurements.current;
    const top = sections[section];
    if (group === undefined || content === undefined || viewport === undefined || top === undefined) {
      pendingSection.current = section;
      return;
    }
    pendingSection.current = undefined;
    const inset = Platform.OS === "ios" ? headerHeight : 0;
    const target = Math.min(group + top - inset, Math.max(content - viewport, -inset));
    scrollRef.current?.scrollTo({ y: target, animated: !reducedMotion });
  };

  const flushPendingScroll = () => {
    if (pendingSection.current) scrollToSection(pendingSection.current);
  };

  const openSection = (section: ProductSection) => {
    if (openSections.includes(section)) {
      scrollToSection(section);
      return;
    }
    pendingSection.current = section;
    setOpenSections((current) => [...current, section]);
  };

  const toggleSection = (section: ProductSection, open: boolean) =>
    setOpenSections((current) => (open ? [...current, section] : current.filter((item) => item !== section)));

  const openTrail = (slugs: string[]) => openRoute(`/browse/${slugs.join("/")}`);

  const panels: Record<ProductSection, ReactNode> = {
    overview: <OverviewPanel product={product} labels={labels} />,
    specifications: <SpecificationsPanel product={product} labels={labels} />,
    reviews: <ReviewsPanel product={product} />,
    shipping: <ShippingPanel onOpenOrders={() => requireAccount("/account/orders")} />,
  };

  return (
    <Screen edges={[]} testID="screen-C3">
      <Stack.Screen options={{ title: "", headerRight: () => <ProductHeaderActions product={product} /> }} />
      <ScrollView
        ref={scrollRef}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: theme.space[8] }}
        onLayout={(event) => {
          measurements.current.viewport = event.nativeEvent.layout.height;
          flushPendingScroll();
        }}
        onContentSizeChange={(_, height) => {
          measurements.current.content = height;
          flushPendingScroll();
        }}
      >
        <ProductGallery imageUrl={product.imageUrl} />
        <View style={{ gap: theme.space[1.5], paddingTop: theme.space[3.5], paddingHorizontal: theme.size.screenX }}>
          {trail.length > 0 ? <Breadcrumb trail={trail} onOpen={openTrail} /> : null}
          <Text color="muted" style={{ fontSize: 13, lineHeight: 18 }}>
            {product.brand}
          </Text>
          <Text variant="productName" accessibilityRole="header">
            {product.name}
          </Text>
          <Rating
            variant="full"
            rating={product.rating}
            reviews={product.reviews}
            onPress={() => openSection("reviews")}
          />
          <PriceRow product={product} />
          {status.kind === "low_stock" ? (
            <Text font="semibold" color="deal" style={{ fontSize: 13, lineHeight: 18 }}>
              {`Only ${status.left} left`}
            </Text>
          ) : null}
        </View>
        {archived ? (
          <UnavailableNotice shelf={trail[trail.length - 1]} onOpenShelf={openTrail} />
        ) : hasColourChoice(product) ? (
          <ColourPicker colours={product.colours} selected={colour} onSelect={setColour} />
        ) : null}
        <DeliveryCard eta={eta} />
        <SoldBy brand={product.brand} />
        <View
          onLayout={(event) => {
            measurements.current.group = event.nativeEvent.layout.y;
            flushPendingScroll();
          }}
          style={{
            marginTop: theme.space[5],
            marginHorizontal: theme.size.screenX,
            borderTopWidth: 1,
            borderTopColor: theme.c.line1,
          }}
        >
          {PRODUCT_SECTIONS.map((section) => (
            <View
              key={section}
              onLayout={(event) => {
                measurements.current.sections[section] = event.nativeEvent.layout.y;
                flushPendingScroll();
              }}
            >
              <Accordion
                title={sectionTitle(section, product)}
                expanded={openSections.includes(section)}
                onToggle={(open) => toggleSection(section, open)}
                testID={`section-${section}`}
              >
                {panels[section]}
              </Accordion>
            </View>
          ))}
        </View>
      </ScrollView>
      {archived ? null : <BuyBar product={product} colour={colour} soldOut={status.kind === "sold_out"} />}
    </Screen>
  );
}
