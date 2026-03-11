import { useState, useMemo, createContext, useContext, useEffect } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  TextInput,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withTiming,
  interpolate,
  type SharedValue,
} from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { BlurView } from "expo-blur";
import Ionicons from "@expo/vector-icons/Ionicons";
import { MicButton } from "../components/MicButton";

const CARD_WIDTH = 170;
const CARD_HEIGHT = 248;
const GAP = 12;
const COLS = 9;
const ROWS = 30;
const TOTAL_CARDS = COLS * ROWS;

const GRID_BACKGROUNDS = [
  require("../assets/images/profile-page/grid/grid-1.png"),
  require("../assets/images/profile-page/grid/grid-2.png"),
  require("../assets/images/profile-page/grid/grid-3.png"),
  require("../assets/images/profile-page/grid/grid-4.png"),
  require("../assets/images/profile-page/grid/grid-5.png"),
  require("../assets/images/profile-page/grid/grid-6.png"),
  require("../assets/images/profile-page/grid/grid-7.png"),
];

const AVATAR_PHOTOS = [
  require("../assets/images/photos/jampersant_a_20-something_ginger_guy_waving_at_the_camera_--v_7_e42db0d4-9784-489e-9330-99e5a2063f83.png"),
  require("../assets/images/photos/johndaggy_Attractive_red_head_man_professional_selfie_--v_7_f51a0f49-bc94-40d6-b420-112a462658a7.png"),
  require("../assets/images/photos/pliselonpli_Beautiful_young_tearful_fair_skinned_french_girl_lo_ea77b466-6543-4300-adb1-f79a6ce723e7.png"),
];

const FILTER_PILLS = ["Near Me", "Youtube", "Music video", "Sharp Cuts", "Your Style"];

const TITLES = [
  "Our Craft", "Fresh Fade", "Look Sharp", "Fresh You", "Style Up", "Edge Out",
  "Clean Cut", "Bold Look", "Sharp Line", "Next Level", "Prime Cut", "Urban Flow",
  "Class Act", "Pure Form", "Razor Edge", "Smooth Move", "Top Tier", "Core Style",
  "Vibe Check", "Stand Out", "Peak Form", "True Edge", "Raw Craft", "Solid Look",
  "Clear Cut", "Fine Line", "Net Result", "Full Send", "High Note", "Main Stage",
];

const HANDLES = ["@griffin", "@perry", "@parker", "@morgan", "@blake", "@reese", "@jordan", "@cameron", "@skyler", "@alex"];

function buildMockCards() {
  return Array.from({ length: TOTAL_CARDS }, (_, i) => ({
    id: `bookmark-${i}`,
    title: TITLES[i % TITLES.length],
    handle: HANDLES[i % HANDLES.length],
    priceUsd: [28, 81, 45, 120, 65, 99, 32, 150, 55, 72][i % 10],
    backgroundIndex: i % GRID_BACKGROUNDS.length,
    avatarIndex: i % AVATAR_PHOTOS.length,
  }));
}

const MOCK_CARDS = buildMockCards();

const GRID_CONTENT_WIDTH = COLS * CARD_WIDTH + (COLS - 1) * GAP;
const GRID_CONTENT_HEIGHT = ROWS * CARD_HEIGHT + (ROWS - 1) * GAP;

type GridScrollContextValue = {
  offsetX: SharedValue<number>;
  offsetY: SharedValue<number>;
  gestureX: SharedValue<number>;
  gestureY: SharedValue<number>;
  viewportWidth: number;
  viewportHeight: number;
};

const GridScrollContext = createContext<GridScrollContextValue | null>(null);

function BookmarkCard({
  item,
  index,
  left,
  top,
}: {
  item: (typeof MOCK_CARDS)[0];
  index: number;
  left: number;
  top: number;
}) {
  const ctx = useContext(GridScrollContext);
  if (!ctx) return null;

  const { offsetX, offsetY, gestureX, gestureY, viewportWidth, viewportHeight } = ctx;

  const animatedStyle = useAnimatedStyle(() => {
    "worklet";
    const x = offsetX.value + gestureX.value;
    const y = offsetY.value + gestureY.value;
    const cardLeft = left + x;
    const cardTop = top + y;
    const cardRight = cardLeft + CARD_WIDTH;
    const cardBottom = cardTop + CARD_HEIGHT;

    const visibleLeft = Math.max(0, cardLeft);
    const visibleTop = Math.max(0, cardTop);
    const visibleRight = Math.min(viewportWidth, cardRight);
    const visibleBottom = Math.min(viewportHeight, cardBottom);

    const visibleWidth = Math.max(0, visibleRight - visibleLeft);
    const visibleHeight = Math.max(0, visibleBottom - visibleTop);
    const visibleArea = visibleWidth * visibleHeight;
    const totalArea = CARD_WIDTH * CARD_HEIGHT;
    const visibility = totalArea > 0 ? visibleArea / totalArea : 0;

    const opacity = interpolate(visibility, [0, 0.15, 0.4, 0.65, 1], [0, 0.2, 0.55, 0.85, 1], "clamp");
    const scale = interpolate(visibility, [0, 0.25, 0.5, 0.75, 1], [0.6, 0.75, 0.88, 0.96, 1], "clamp");

    return {
      opacity,
      transform: [{ scale }],
    };
  }, [left, top, viewportWidth, viewportHeight]);

  return (
    <Animated.View
      nativeID={`bookmark-card-${index}`}
      style={[styles.card, styles.cardPosition, { left, top }, animatedStyle]}
      pointerEvents="box-none"
    >
      <Image
        source={GRID_BACKGROUNDS[item.backgroundIndex]}
        style={styles.cardBackgroundImage}
        resizeMode="cover"
      />
      <View style={styles.cardAvatarWrap}>
        <Image
          source={AVATAR_PHOTOS[item.avatarIndex]}
          style={styles.cardAvatar}
          resizeMode="cover"
        />
      </View>
      <View style={styles.cardFooter}>
        <View style={styles.cardFooterLeft}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.cardHandle} numberOfLines={1}>
            {item.handle}
          </Text>
        </View>
        <Text style={styles.cardPrice}>${item.priceUsd}</Text>
      </View>
    </Animated.View>
  );
}

const SEARCH_BAR_SLIDE_OFFSET = 320;

export default function BookmarkScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [activeFilter, setActiveFilter] = useState(0);
  const [searchBarVisible, setSearchBarVisible] = useState(false);
  const searchBarWidth = useSharedValue(0);

  useEffect(() => {
    searchBarWidth.value = withTiming(searchBarVisible ? SEARCH_BAR_SLIDE_OFFSET : 0, {
      duration: 280,
    });
  }, [searchBarVisible, searchBarWidth]);

  const topBarHeight = insets.top || 44;
  const filterHeight = 56;
  const bottomBarHeight = 56 + 24 + (insets.bottom || 0);
  const gridViewportHeight = windowHeight;
  const gridViewportWidth = windowWidth;

  const minX = Math.min(0, windowWidth - GRID_CONTENT_WIDTH);
  const maxX = 0;
  const minY = Math.min(0, windowHeight - GRID_CONTENT_HEIGHT);
  const maxY = 0;

  const offsetX = useSharedValue(0);
  const offsetY = useSharedValue(0);
  const gestureX = useSharedValue(0);
  const gestureY = useSharedValue(0);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .onUpdate((e) => {
          let tx = e.translationX;
          let ty = e.translationY;
          const candidateX = offsetX.value + tx;
          const candidateY = offsetY.value + ty;
          if (candidateX > maxX) tx = maxX - offsetX.value;
          if (candidateX < minX) tx = minX - offsetX.value;
          if (candidateY > maxY) ty = maxY - offsetY.value;
          if (candidateY < minY) ty = minY - offsetY.value;
          gestureX.value = tx;
          gestureY.value = ty;
        })
        .onEnd((e) => {
          const newX = Math.min(maxX, Math.max(minX, offsetX.value + e.translationX));
          const newY = Math.min(maxY, Math.max(minY, offsetY.value + e.translationY));
          offsetX.value = newX;
          offsetY.value = newY;
          gestureX.value = 0;
          gestureY.value = 0;
          offsetX.value = withDecay({
            velocity: e.velocityX,
            clamp: [minX, maxX],
            deceleration: 0.9975,
          });
          offsetY.value = withDecay({
            velocity: e.velocityY,
            clamp: [minY, maxY],
            deceleration: 0.9975,
          });
        }),
    [minX, maxX, minY, maxY]
  );

  const gridAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: offsetX.value + gestureX.value },
      { translateY: offsetY.value + gestureY.value },
    ],
  }));

  const contextValue: GridScrollContextValue = {
    offsetX,
    offsetY,
    gestureX,
    gestureY,
    viewportWidth: gridViewportWidth,
    viewportHeight: gridViewportHeight,
  };

  const searchBarAnimatedStyle = useAnimatedStyle(() => ({
    width: searchBarWidth.value,
    overflow: "hidden" as const,
  }));

  return (
    <View nativeID="bookmark-screen" style={styles.screen}>
      {/* Grid full screen - behind everything */}
      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.gridViewport, { width: windowWidth, height: windowHeight }]}>
          <GridScrollContext.Provider value={contextValue}>
            <Animated.View
              style={[
                styles.gridContent,
                {
                  width: GRID_CONTENT_WIDTH,
                  height: GRID_CONTENT_HEIGHT,
                },
                gridAnimatedStyle,
              ]}
            >
              {MOCK_CARDS.map((item, index) => {
                const col = index % COLS;
                const row = Math.floor(index / COLS);
                const left = col * (CARD_WIDTH + GAP);
                const top = row * (CARD_HEIGHT + GAP);
                return (
                  <BookmarkCard
                    key={item.id}
                    item={item}
                    index={index}
                    left={left}
                    top={top}
                  />
                );
              })}
            </Animated.View>
          </GridScrollContext.Provider>
        </Animated.View>
      </GestureDetector>

      {/* Top bar overlay - blur nos itens apenas */}
      <View
        nativeID="bookmark-filter"
        style={[
          styles.filterOverlay,
          {
            paddingTop: topBarHeight,
            paddingHorizontal: 20,
            height: topBarHeight + filterHeight,
          },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.filterRow}>
          {/* Search icon - blur no item */}
          <View style={styles.searchButtonWrap}>
            {Platform.OS !== "web" && (
              <BlurView
                intensity={40}
                tint="dark"
                style={[StyleSheet.absoluteFillObject, styles.searchButtonBlur]}
                pointerEvents="none"
              />
            )}
            {Platform.OS === "web" && (
              <View style={[StyleSheet.absoluteFillObject, styles.searchButtonBlurWeb]} pointerEvents="none" />
            )}
            <Pressable
              nativeID="bookmark-btn-search"
              hitSlop={12}
              onPress={() => setSearchBarVisible((v) => !v)}
              style={styles.searchButton}
            >
              <Ionicons name="search-outline" size={24} color="#ffffff" />
            </Pressable>
          </View>
          {/* Search bar - pushes pills to the right */}
          <Animated.View style={[styles.searchBarContainer, searchBarAnimatedStyle]}>
            <View style={styles.searchBarInner}>
              <Ionicons name="search-outline" size={20} color="rgba(255,255,255,0.6)" />
              <TextInput
                placeholder="Search..."
                placeholderTextColor="rgba(255,255,255,0.4)"
                style={styles.searchBarInput}
                autoFocus={searchBarVisible}
              />
              <Pressable
                hitSlop={8}
                onPress={() => setSearchBarVisible(false)}
                style={styles.searchBarClose}
              >
                <Ionicons name="close" size={20} color="#ffffff" />
              </Pressable>
            </View>
          </Animated.View>
          {/* Pills - blur em cada item */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterPillsContent}
            style={styles.filterPillsScroll}
          >
            {FILTER_PILLS.map((label, i) => (
              <View key={label} style={styles.pillWrap}>
                {Platform.OS !== "web" && (
                  <BlurView
                    intensity={40}
                    tint="dark"
                    style={[StyleSheet.absoluteFillObject, styles.pillBlur]}
                    pointerEvents="none"
                  />
                )}
                {Platform.OS === "web" && (
                  <View style={[StyleSheet.absoluteFillObject, styles.pillBlurWeb]} pointerEvents="none" />
                )}
                <Pressable
                  nativeID={`bookmark-filter-${i}`}
                  onPress={() => setActiveFilter(i)}
                  style={[styles.pill, activeFilter === i ? styles.pillActive : styles.pillInactive]}
                >
                  <Text
                    style={[
                      styles.pillText,
                      activeFilter === i ? styles.pillTextActive : styles.pillTextInactive,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* Bottom bar overlay - fixed */}
      <View
        nativeID="bookmark-bottom-bar"
        style={[
          styles.bottomBarOverlay,
          {
            paddingBottom: insets.bottom + 24,
            paddingHorizontal: 20,
          },
        ]}
        pointerEvents="box-none"
      >
        <View className="flex-row justify-between items-end pt-6" style={{ width: "100%" }}>
          <Pressable nativeID="btn-add" className="w-14 h-14 rounded-full bg-white items-center justify-center">
            <Ionicons name="add" size={28} color="#0a0a0a" />
          </Pressable>
          <View nativeID="mic-button-wrapper" className="flex-1 items-center justify-center">
            <MicButton />
          </View>
          <Pressable nativeID="btn-keyboard" className="w-14 h-14 rounded-full bg-white items-center justify-center">
            <Ionicons name="keypad-outline" size={24} color="#0a0a0a" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  gridViewport: {
    position: "absolute",
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
    overflow: "hidden",
  },
  gridContent: {
    position: "absolute",
    left: 0,
    top: 0,
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 16,
    overflow: "hidden",
  },
  cardPosition: {
    position: "absolute",
    left: 0,
    top: 0,
  },
  cardBackgroundImage: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    position: "absolute",
    left: 0,
    top: 0,
  },
  cardAvatarWrap: {
    position: "absolute",
    top: 10,
    left: 10,
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.4)",
    overflow: "hidden",
  },
  cardAvatar: {
    width: "100%",
    height: "100%",
  },
  cardFooter: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  cardFooterLeft: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontFamily: "NeueHaasDisplay-Bold",
    fontSize: 16,
    color: "#ffffff",
  },
  cardHandle: {
    fontFamily: "NeueHaasDisplay-Roman",
    fontSize: 12,
    color: "rgba(255,255,255,0.7)",
    marginTop: 2,
  },
  cardPrice: {
    fontFamily: "NeueHaasDisplay-Bold",
    fontSize: 14,
    color: "#ffffff",
    marginLeft: 8,
  },
  filterOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    zIndex: 10,
    justifyContent: "flex-end",
  },
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 56,
    gap: 12,
  },
  searchButtonWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: "hidden",
    position: "relative",
  },
  searchButtonBlur: {
    borderRadius: 20,
  },
  searchButtonBlurWeb: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 20,
  },
  searchButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBarContainer: {
    justifyContent: "center",
    minWidth: 0,
  },
  pillWrap: {
    position: "relative",
    overflow: "hidden",
    borderRadius: 999,
  },
  pillBlur: {
    borderRadius: 999,
  },
  pillBlurWeb: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 999,
  },
  searchBarInner: {
    width: SEARCH_BAR_SLIDE_OFFSET,
    flexDirection: "row",
    alignItems: "center",
    height: 40,
    paddingHorizontal: 12,
    gap: 8,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  searchBarInput: {
    flex: 1,
    fontFamily: "NeueHaasDisplay-Roman",
    fontSize: 15,
    color: "#ffffff",
    paddingVertical: 0,
  },
  searchBarClose: {
    padding: 4,
  },
  filterPillsScroll: {
    flex: 1,
    minWidth: 0,
  },
  filterPillsContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingRight: 20,
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  pillActive: {
    backgroundColor: "rgba(255,255,255,0.25)",
  },
  pillInactive: {
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  pillText: {
    fontFamily: "NeueHaasDisplay-Roman",
    fontSize: 14,
  },
  pillTextActive: {
    color: "#ffffff",
  },
  pillTextInactive: {
    color: "rgba(255,255,255,0.7)",
  },
  bottomBarOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
  },
});
