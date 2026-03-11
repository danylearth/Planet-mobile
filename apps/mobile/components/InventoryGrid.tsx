import { useCallback } from "react";
import { View, Image, StyleSheet, useWindowDimensions } from "react-native";
import type { ImageSourcePropType } from "react-native";
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  interpolate,
  type SharedValue,
} from "react-native-reanimated";

const ITEM_SIZE = 72;
const ITEM_MARGIN = 10;
const ITEM_TOTAL = ITEM_SIZE + ITEM_MARGIN * 2;
const CENTER_SCALE = 1;
const EDGE_SCALE = 0.78;

/** Lighten hex for container background (almost white, tinted by base color) */
export function lightenHex(hex: string, mix = 0.92): string {
  const n = hex.replace("#", "");
  const r = Math.min(255, Math.round(parseInt(n.slice(0, 2), 16) * (1 - mix) + 255 * mix));
  const g = Math.min(255, Math.round(parseInt(n.slice(2, 4), 16) * (1 - mix) + 255 * mix));
  const b = Math.min(255, Math.round(parseInt(n.slice(4, 6), 16) * (1 - mix) + 255 * mix));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

export interface InventoryGridItem {
  id: string;
  baseColor: string;
  image: ImageSourcePropType;
}

function InventoryItemCell({
  item,
  index,
  scrollX,
  centerOffset,
}: {
  item: InventoryGridItem;
  index: number;
  scrollX: SharedValue<number>;
  centerOffset: number;
}) {
  const animatedStyle = useAnimatedStyle(() => {
    const itemCenter = index * ITEM_TOTAL + ITEM_SIZE / 2 + ITEM_MARGIN;
    const distance = Math.abs(scrollX.value + centerOffset - itemCenter);
    const scale = interpolate(distance, [0, ITEM_TOTAL * 2], [CENTER_SCALE, EDGE_SCALE], "clamp");
    return {
      transform: [{ scale }],
    };
  }, [index, centerOffset]);

  const bgColor = lightenHex(item.baseColor);

  return (
    <Animated.View
      style={[
        styles.cell,
        {
          width: ITEM_SIZE + ITEM_MARGIN * 2,
          marginHorizontal: ITEM_MARGIN,
          backgroundColor: bgColor,
          borderRadius: (ITEM_SIZE + ITEM_MARGIN * 2) / 2,
        },
        animatedStyle,
      ]}
    >
      <View style={[styles.imageWrap, { width: ITEM_SIZE, height: ITEM_SIZE, borderRadius: ITEM_SIZE / 2 }]}>
        <Image source={item.image} style={styles.image} resizeMode="cover" />
      </View>
    </Animated.View>
  );
}

export function InventoryGrid({ items }: { items: InventoryGridItem[] }) {
  const { width } = useWindowDimensions();
  const scrollX = useSharedValue(0);
  const centerOffset = (width - ITEM_TOTAL) / 2;

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollX.value = e.contentOffset.x;
    },
  });

  const paddingHorizontal = Math.max(0, (width - ITEM_TOTAL) / 2);

  return (
    <Animated.ScrollView
      onScroll={scrollHandler}
      scrollEventThrottle={16}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[
        styles.scrollContent,
        {
          paddingHorizontal,
          paddingVertical: 16,
        },
      ]}
      snapToInterval={ITEM_TOTAL}
      snapToAlignment="start"
      decelerationRate="fast"
    >
      {items.map((item, index) => (
        <InventoryItemCell
          key={item.id}
          item={item}
          index={index}
          scrollX={scrollX}
          centerOffset={centerOffset}
        />
      ))}
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    alignItems: "center",
  },
  cell: {
    alignItems: "center",
    justifyContent: "center",
    padding: ITEM_MARGIN,
  },
  imageWrap: {
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
  },
});
