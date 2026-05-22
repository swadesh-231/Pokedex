import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

type Pokemon = {
  name: string;
  url: string;
};

type PokemonListResponse = {
  results: Pokemon[];
  next: string | null;
};

const PAGE_SIZE = 10;
const FIRST_PAGE_URL = `https://pokeapi.co/api/v2/pokemon?limit=${PAGE_SIZE}`;
const END_REACHED_OFFSET = 200;

const getPokemonId = (url: string) => {
  const match = url.match(/\/pokemon\/(\d+)\/?$/);
  return match ? match[1] : "0";
};

const getSpriteUrl = (id: string) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

function usePokemonList() {
  const [items, setItems] = useState<Pokemon[]>([]);
  const [nextUrl, setNextUrl] = useState<string | null>(FIRST_PAGE_URL);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadMore = useCallback(async () => {
    if (!nextUrl || loadingMore) return;
    const isFirstPage = items.length === 0;
    isFirstPage ? setLoading(true) : setLoadingMore(true);
    try {
      const response = await fetch(nextUrl);
      const result: PokemonListResponse = await response.json();
      setItems((prev) => [...prev, ...result.results]);
      setNextUrl(result.next);
    } catch (error) {
      console.log(error);
    } finally {
      isFirstPage ? setLoading(false) : setLoadingMore(false);
    }
  }, [nextUrl, loadingMore, items.length]);

  useEffect(() => {
    loadMore();
  }, []);

  return { items, loading, loadingMore, loadMore, hasMore: nextUrl !== null };
}

function PokemonCard({ pokemon }: { pokemon: Pokemon }) {
  const spriteUrl = getSpriteUrl(getPokemonId(pokemon.url));
  return (
    <View style={styles.card}>
      <Image source={{ uri: spriteUrl }} style={styles.image} />
      <Text style={styles.name}>{pokemon.name.toUpperCase()}</Text>
    </View>
  );
}

export default function Index() {
  const { items, loading, loadingMore, loadMore, hasMore } = usePokemonList();

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const distanceFromBottom =
      contentSize.height - (layoutMeasurement.height + contentOffset.y);
    if (distanceFromBottom < END_REACHED_OFFSET) {
      loadMore();
    }
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      onScroll={handleScroll}
      scrollEventThrottle={16}
    >
      {items.map((pokemon) => (
        <PokemonCard key={pokemon.name} pokemon={pokemon} />
      ))}
      {loadingMore && (
        <View style={styles.footer}>
          <ActivityIndicator size="small" />
        </View>
      )}
      {!hasMore && items.length > 0 && (
        <Text style={styles.endText}>You&apos;ve caught them all!</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  content: {
    paddingTop: 50,
    paddingBottom: 24,
  },
  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  footer: {
    paddingVertical: 16,
    alignItems: "center",
  },
  endText: {
    textAlign: "center",
    paddingVertical: 16,
    color: "#666",
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: "#f2f2f2",
  },
  image: {
    width: 70,
    height: 70,
    marginRight: 16,
  },
  name: {
    fontSize: 18,
    fontWeight: "bold",
  },
});
