import React, { useState, useRef, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    Dimensions,
    TouchableOpacity,
    Animated,
    ActivityIndicator,
    ScrollView,
    Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useThemeStore } from '../src/stores/theme-store';
import { useAuthStore, UserPreferences } from '../src/stores/auth-store';

const { width, height } = Dimensions.get('window');

// ========== DATA ==========

interface OnboardingPage {
    id: string;
    type: 'intro' | 'preference';
    icon?: string;
    title: string;
    description: string;
}

const INTRO_PAGES: OnboardingPage[] = [
    {
        id: 'intro-1',
        type: 'intro',
        icon: 'scan-outline',
        title: 'Scan Products',
        description: 'Easily scan barcodes or use your camera to identify groceries instantly.',
    },
    {
        id: 'intro-2',
        type: 'intro',
        icon: 'basket-outline',
        title: 'Track Your Pantry',
        description: "Keep track of what you have at home. Never forget what's in your kitchen.",
    },
    {
        id: 'intro-3',
        type: 'intro',
        icon: 'restaurant-outline',
        title: 'Get Recipe Ideas',
        description: 'Discover delicious recipes based on ingredients you already have.',
    },
];

const DIET_OPTIONS = [
    { label: 'Vegetarian', icon: '🥬', value: 'vegetarian' },
    { label: 'Non-Vegetarian', icon: '🍖', value: 'non-veg' },
    { label: 'Vegan', icon: '🌱', value: 'vegan' },
    { label: 'Pescatarian', icon: '🐟', value: 'pescatarian' },
    { label: 'Flexitarian', icon: '🍽️', value: 'flexitarian' },
];

const ALLERGY_OPTIONS = [
    { label: 'Nuts', icon: '🥜', value: 'nuts' },
    { label: 'Gluten', icon: '🌾', value: 'gluten' },
    { label: 'Dairy', icon: '🥛', value: 'dairy' },
    { label: 'Eggs', icon: '🥚', value: 'eggs' },
    { label: 'Shellfish', icon: '🦐', value: 'shellfish' },
    { label: 'Soy', icon: '🫘', value: 'soy' },
    { label: 'Sesame', icon: '🫛', value: 'sesame' },
    { label: 'None', icon: '✅', value: 'none' },
];

const CUISINE_OPTIONS = [
    { label: 'Indian', icon: '🇮🇳', value: 'indian' },
    { label: 'Chinese', icon: '🇨🇳', value: 'chinese' },
    { label: 'Italian', icon: '🇮🇹', value: 'italian' },
    { label: 'Mexican', icon: '🇲🇽', value: 'mexican' },
    { label: 'Thai', icon: '🇹🇭', value: 'thai' },
    { label: 'Japanese', icon: '🇯🇵', value: 'japanese' },
    { label: 'Korean', icon: '🇰🇷', value: 'korean' },
    { label: 'Mediterranean', icon: '🫒', value: 'mediterranean' },
    { label: 'American', icon: '🇺🇸', value: 'american' },
    { label: 'Middle Eastern', icon: '🧆', value: 'middle-eastern' },
];

const SKILL_OPTIONS = [
    { label: 'Beginner', icon: '👶', value: 'beginner', desc: 'I can make eggs & toast' },
    { label: 'Intermediate', icon: '👨‍🍳', value: 'intermediate', desc: 'I cook regularly at home' },
    { label: 'Advanced', icon: '🧑‍🍳', value: 'advanced', desc: 'I love trying complex recipes' },
];

const HEALTH_GOAL_OPTIONS = [
    { label: 'Weight Loss', icon: '⚖️', value: 'weight-loss' },
    { label: 'Muscle Gain', icon: '💪', value: 'muscle-gain' },
    { label: 'Heart Health', icon: '❤️', value: 'heart-health' },
    { label: 'More Energy', icon: '⚡', value: 'more-energy' },
    { label: 'Balanced Diet', icon: '🥗', value: 'balanced-diet' },
    { label: 'No Specific Goal', icon: '😊', value: 'none' },
];

const HOUSEHOLD_SIZES = [1, 2, 3, 4, 5];

// ========== TOTAL STEPS ==========
// 0-2: Intro slides, 3: Diet, 4: Allergies, 5: Cuisines, 6: Skill + Household, 7: Health Goals
const TOTAL_STEPS = 8;
const PREF_START = 3; // Where preference selection starts

// ========== COMPONENT ==========

export default function OnboardingScreen() {
    const router = useRouter();
    const colors = useThemeStore((s) => s.colors);
    const { updatePreferences, isAuthenticated } = useAuthStore();

    const [currentStep, setCurrentStep] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const slideAnim = useRef(new Animated.Value(0)).current;

    // Preference state
    const [diet, setDiet] = useState<string | null>(null);
    const [allergies, setAllergies] = useState<string[]>([]);
    const [cuisines, setCuisines] = useState<string[]>([]);
    const [cookingSkill, setCookingSkill] = useState<string | null>(null);
    const [householdSize, setHouseholdSize] = useState(2);
    const [healthGoals, setHealthGoals] = useState<string[]>([]);

    const animateTransition = useCallback((toStep: number) => {
        const direction = toStep > currentStep ? 1 : -1;
        Animated.sequence([
            Animated.timing(slideAnim, {
                toValue: -direction * 50,
                duration: 150,
                useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
            }),
        ]).start();
        setCurrentStep(toStep);
    }, [currentStep, slideAnim]);

    const handleNext = useCallback(() => {
        if (currentStep < TOTAL_STEPS - 1) {
            animateTransition(currentStep + 1);
        }
    }, [currentStep, animateTransition]);

    const handleBack = useCallback(() => {
        if (currentStep > 0) {
            animateTransition(currentStep - 1);
        }
    }, [currentStep, animateTransition]);

    const handleComplete = useCallback(async () => {
        setIsSaving(true);
        try {
            const prefs: UserPreferences = {
                onboardingComplete: true,
            };
            if (diet) prefs.diet = diet;
            if (allergies.length > 0 && !allergies.includes('none')) prefs.allergies = allergies;
            if (cuisines.length > 0) prefs.cuisinePreference = cuisines;
            if (cookingSkill) prefs.cookingSkill = cookingSkill;
            prefs.householdSize = householdSize;
            if (healthGoals.length > 0 && !healthGoals.includes('none')) prefs.healthGoals = healthGoals;

            if (isAuthenticated) {
                await updatePreferences(prefs);
            }
            await AsyncStorage.setItem('onboarding_complete', 'true');
            router.replace('/(tabs)/scan');
        } catch (error) {
            Alert.alert('Error', 'Failed to save preferences. You can update them later in Settings.');
            await AsyncStorage.setItem('onboarding_complete', 'true');
            router.replace('/(tabs)/scan');
        } finally {
            setIsSaving(false);
        }
    }, [diet, allergies, cuisines, cookingSkill, householdSize, healthGoals, isAuthenticated, updatePreferences, router]);

    const handleSkip = useCallback(async () => {
        await AsyncStorage.setItem('onboarding_complete', 'true');
        router.replace('/(tabs)/scan');
    }, [router]);

    const toggleArrayItem = (arr: string[], item: string, setter: (val: string[]) => void) => {
        if (item === 'none') {
            setter(['none']);
            return;
        }
        const filtered = arr.filter((a) => a !== 'none');
        if (filtered.includes(item)) {
            setter(filtered.filter((a) => a !== item));
        } else {
            setter([...filtered, item]);
        }
    };

    // ========== STYLES ==========
    const styles = createStyles(colors);

    // ========== PROGRESS BAR ==========
    const progressPercent = ((currentStep + 1) / TOTAL_STEPS) * 100;

    // ========== RENDER STEPS ==========
    const renderIntro = (page: OnboardingPage) => (
        <View style={styles.introContainer}>
            <View style={[styles.iconCircle, { backgroundColor: colors.accent + '18' }]}>
                <Ionicons name={page.icon as any} size={64} color={colors.accent} />
            </View>
            <Text style={[styles.introTitle, { color: colors.textPrimary }]}>{page.title}</Text>
            <Text style={[styles.introDesc, { color: colors.textSecondary }]}>{page.description}</Text>
        </View>
    );

    const renderChipSelector = (
        options: { label: string; icon: string; value: string; desc?: string }[],
        selected: string | string[] | null,
        onSelect: (value: string) => void,
        multiSelect = false,
    ) => (
        <View style={styles.chipGrid}>
            {options.map((opt) => {
                const isSelected = multiSelect
                    ? (selected as string[])?.includes(opt.value)
                    : selected === opt.value;

                return (
                    <TouchableOpacity
                        key={opt.value}
                        style={[
                            styles.chip,
                            {
                                backgroundColor: isSelected ? colors.accent + '20' : colors.surface,
                                borderColor: isSelected ? colors.accent : colors.border,
                            },
                        ]}
                        onPress={() => onSelect(opt.value)}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.chipIcon}>{opt.icon}</Text>
                        <Text
                            style={[
                                styles.chipLabel,
                                { color: isSelected ? colors.accent : colors.textPrimary },
                            ]}
                        >
                            {opt.label}
                        </Text>
                        {opt.desc && (
                            <Text style={[styles.chipDesc, { color: colors.textTertiary }]}>
                                {opt.desc}
                            </Text>
                        )}
                        {isSelected && (
                            <View style={[styles.chipCheck, { backgroundColor: colors.accent }]}>
                                <Ionicons name="checkmark" size={12} color="#fff" />
                            </View>
                        )}
                    </TouchableOpacity>
                );
            })}
        </View>
    );

    const renderPreferenceStep = () => {
        switch (currentStep) {
            case 3: // Diet
                return (
                    <View style={styles.prefContainer}>
                        <Text style={[styles.prefTitle, { color: colors.textPrimary }]}>
                            What's your diet type?
                        </Text>
                        <Text style={[styles.prefSubtitle, { color: colors.textSecondary }]}>
                            This helps us suggest the right recipes for you
                        </Text>
                        {renderChipSelector(DIET_OPTIONS, diet, setDiet)}
                    </View>
                );
            case 4: // Allergies
                return (
                    <View style={styles.prefContainer}>
                        <Text style={[styles.prefTitle, { color: colors.textPrimary }]}>
                            Any food allergies?
                        </Text>
                        <Text style={[styles.prefSubtitle, { color: colors.textSecondary }]}>
                            Select all that apply, we'll keep your recipes safe
                        </Text>
                        {renderChipSelector(
                            ALLERGY_OPTIONS,
                            allergies,
                            (val) => toggleArrayItem(allergies, val, setAllergies),
                            true,
                        )}
                    </View>
                );
            case 5: // Cuisines
                return (
                    <View style={styles.prefContainer}>
                        <Text style={[styles.prefTitle, { color: colors.textPrimary }]}>
                            Favourite cuisines?
                        </Text>
                        <Text style={[styles.prefSubtitle, { color: colors.textSecondary }]}>
                            Pick as many as you like
                        </Text>
                        {renderChipSelector(
                            CUISINE_OPTIONS,
                            cuisines,
                            (val) => toggleArrayItem(cuisines, val, setCuisines),
                            true,
                        )}
                    </View>
                );
            case 6: // Cooking Skill + Household Size
                return (
                    <View style={styles.prefContainer}>
                        <Text style={[styles.prefTitle, { color: colors.textPrimary }]}>
                            Your cooking level?
                        </Text>
                        <Text style={[styles.prefSubtitle, { color: colors.textSecondary }]}>
                            We'll match recipe complexity to your skill
                        </Text>
                        {renderChipSelector(SKILL_OPTIONS, cookingSkill, setCookingSkill)}

                        <View style={styles.householdSection}>
                            <Text style={[styles.householdLabel, { color: colors.textPrimary }]}>
                                Household size
                            </Text>
                            <View style={styles.householdRow}>
                                {HOUSEHOLD_SIZES.map((size) => (
                                    <TouchableOpacity
                                        key={size}
                                        style={[
                                            styles.sizeButton,
                                            {
                                                backgroundColor:
                                                    householdSize === size
                                                        ? colors.accent
                                                        : colors.surface,
                                                borderColor:
                                                    householdSize === size
                                                        ? colors.accent
                                                        : colors.border,
                                            },
                                        ]}
                                        onPress={() => setHouseholdSize(size)}
                                    >
                                        <Text
                                            style={[
                                                styles.sizeText,
                                                {
                                                    color:
                                                        householdSize === size
                                                            ? '#fff'
                                                            : colors.textPrimary,
                                                },
                                            ]}
                                        >
                                            {size === 5 ? '5+' : String(size)}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </View>
                );
            case 7: // Health Goals
                return (
                    <View style={styles.prefContainer}>
                        <Text style={[styles.prefTitle, { color: colors.textPrimary }]}>
                            Any health goals?
                        </Text>
                        <Text style={[styles.prefSubtitle, { color: colors.textSecondary }]}>
                            We'll tailor nutrition info to your goals
                        </Text>
                        {renderChipSelector(
                            HEALTH_GOAL_OPTIONS,
                            healthGoals,
                            (val) => toggleArrayItem(healthGoals, val, setHealthGoals),
                            true,
                        )}
                    </View>
                );
            default:
                return null;
        }
    };

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            {/* Progress Bar */}
            <View style={styles.progressContainer}>
                <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
                    <Animated.View
                        style={[
                            styles.progressFill,
                            {
                                backgroundColor: colors.accent,
                                width: `${progressPercent}%`,
                            },
                        ]}
                    />
                </View>
                <Text style={[styles.progressText, { color: colors.textTertiary }]}>
                    {currentStep + 1} / {TOTAL_STEPS}
                </Text>
            </View>

            {/* Content */}
            <Animated.View
                style={[
                    styles.contentWrapper,
                    { transform: [{ translateX: slideAnim }] },
                ]}
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {currentStep < PREF_START
                        ? renderIntro(INTRO_PAGES[currentStep])
                        : renderPreferenceStep()}
                </ScrollView>
            </Animated.View>

            {/* Navigation Buttons */}
            <View style={styles.navContainer}>
                {currentStep > 0 ? (
                    <TouchableOpacity
                        style={[styles.backButton, { borderColor: colors.border }]}
                        onPress={handleBack}
                    >
                        <Ionicons name="arrow-back" size={20} color={colors.textSecondary} />
                    </TouchableOpacity>
                ) : (
                    <View style={styles.backPlaceholder} />
                )}

                {/* Skip Button */}
                {currentStep >= PREF_START && (
                    <TouchableOpacity onPress={handleSkip} style={styles.skipButton}>
                        <Text style={[styles.skipText, { color: colors.textTertiary }]}>Skip</Text>
                    </TouchableOpacity>
                )}

                {currentStep < TOTAL_STEPS - 1 ? (
                    <TouchableOpacity
                        style={[styles.nextButton, { backgroundColor: colors.accent }]}
                        onPress={handleNext}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.nextText}>Next</Text>
                        <Ionicons name="arrow-forward" size={18} color="#fff" />
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        style={[styles.nextButton, { backgroundColor: colors.secondary }]}
                        onPress={handleComplete}
                        disabled={isSaving}
                        activeOpacity={0.8}
                    >
                        {isSaving ? (
                            <ActivityIndicator color="#fff" size="small" />
                        ) : (
                            <>
                                <Text style={styles.nextText}>Let's Go!</Text>
                                <Ionicons name="rocket-outline" size={18} color="#fff" />
                            </>
                        )}
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
}

// ========== STYLES ==========

const createStyles = (colors: any) =>
    StyleSheet.create({
        container: {
            flex: 1,
            paddingTop: 60,
        },
        progressContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 24,
            marginBottom: 8,
        },
        progressTrack: {
            flex: 1,
            height: 4,
            borderRadius: 2,
            overflow: 'hidden',
        },
        progressFill: {
            height: '100%',
            borderRadius: 2,
        },
        progressText: {
            fontSize: 12,
            marginLeft: 12,
            fontWeight: '500',
        },
        contentWrapper: {
            flex: 1,
        },
        scrollContent: {
            paddingHorizontal: 24,
            paddingBottom: 24,
            flexGrow: 1,
        },

        // Intro styles
        introContainer: {
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingTop: 40,
        },
        iconCircle: {
            width: 140,
            height: 140,
            borderRadius: 70,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 32,
        },
        introTitle: {
            fontSize: 28,
            fontWeight: '700',
            textAlign: 'center',
            marginBottom: 12,
        },
        introDesc: {
            fontSize: 16,
            textAlign: 'center',
            lineHeight: 24,
            maxWidth: 300,
        },

        // Preference styles
        prefContainer: {
            paddingTop: 24,
        },
        prefTitle: {
            fontSize: 24,
            fontWeight: '700',
            marginBottom: 8,
        },
        prefSubtitle: {
            fontSize: 14,
            lineHeight: 20,
            marginBottom: 24,
        },
        chipGrid: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 10,
        },
        chip: {
            flexDirection: 'column',
            alignItems: 'center',
            paddingVertical: 14,
            paddingHorizontal: 16,
            borderRadius: 14,
            borderWidth: 1.5,
            minWidth: (width - 68) / 2,
            position: 'relative',
        },
        chipIcon: {
            fontSize: 28,
            marginBottom: 6,
        },
        chipLabel: {
            fontSize: 14,
            fontWeight: '600',
        },
        chipDesc: {
            fontSize: 11,
            marginTop: 2,
        },
        chipCheck: {
            position: 'absolute',
            top: 8,
            right: 8,
            width: 20,
            height: 20,
            borderRadius: 10,
            justifyContent: 'center',
            alignItems: 'center',
        },

        // Household size
        householdSection: {
            marginTop: 32,
        },
        householdLabel: {
            fontSize: 16,
            fontWeight: '600',
            marginBottom: 12,
        },
        householdRow: {
            flexDirection: 'row',
            gap: 10,
        },
        sizeButton: {
            width: 52,
            height: 52,
            borderRadius: 14,
            justifyContent: 'center',
            alignItems: 'center',
            borderWidth: 1.5,
        },
        sizeText: {
            fontSize: 18,
            fontWeight: '700',
        },

        // Navigation
        navContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 24,
            paddingVertical: 20,
            paddingBottom: 36,
        },
        backButton: {
            width: 44,
            height: 44,
            borderRadius: 22,
            borderWidth: 1.5,
            justifyContent: 'center',
            alignItems: 'center',
        },
        backPlaceholder: {
            width: 44,
        },
        skipButton: {
            paddingHorizontal: 16,
            paddingVertical: 10,
        },
        skipText: {
            fontSize: 14,
            fontWeight: '500',
        },
        nextButton: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 24,
            paddingVertical: 14,
            borderRadius: 22,
        },
        nextText: {
            color: '#fff',
            fontSize: 16,
            fontWeight: '600',
        },
    });
