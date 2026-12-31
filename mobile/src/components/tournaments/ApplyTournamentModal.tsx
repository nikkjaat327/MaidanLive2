import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  AlertCircle,
  Building2,
  Check,
  ChevronRight,
  MapPin,
  MessageSquare,
  Phone,
  Trophy,
  User,
  Users,
  X,
} from "lucide-react-native";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { extractApiError } from "../../api/client";
import { tournamentsApi } from "../../services/tournamentsApi";
import { teamsApi, type MyTeamItem } from "../../services/teamsApi";
import { useSingleActiveForm } from "../../utils/formManager";
import { TeamAvatar } from "../home/TeamAvatar";
import { triggerLightHaptic } from "../../utils/haptics";

export function ApplyTournamentModal({
  visible,
  tournamentId,
  tournamentName,
  onClose,
  onSubmitted,
}: {
  visible: boolean;
  tournamentId: string;
  tournamentName: string;
  onClose: () => void;
  onSubmitted?: () => void;
}) {
  const { colors, isDark } = useTheme();
  const { user } = useAuth();
  const { showToast } = useToast();
  useSingleActiveForm("apply-tournament", visible, onClose);

  const [myTeams, setMyTeams] = useState<MyTeamItem[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [teamName, setTeamName] = useState("");
  const [city, setCity] = useState("");
  const [captainName, setCaptainName] = useState("");
  const [captainPhone, setCaptainPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{
    teamName?: string;
    captainName?: string;
    captainPhone?: string;
  }>({});

  // Sheet animation
  const sheetH = Math.round(Dimensions.get("window").height * 0.88);
  const translateY = useRef(new Animated.Value(0)).current;
  const closingRef = useRef(false);

  useEffect(() => {
    if (visible) translateY.setValue(0);
  }, [visible, translateY]);

  const dismissWithSlide = () => {
    if (busy || closingRef.current) return;
    closingRef.current = true;
    Animated.timing(translateY, {
      toValue: sheetH,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      closingRef.current = false;
      onClose();
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) =>
        g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx) * 1.2,
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) translateY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 100 || g.vy > 0.7) {
          dismissWithSlide();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            friction: 7,
            tension: 90,
            useNativeDriver: true,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateY, {
          toValue: 0,
          friction: 7,
          tension: 90,
          useNativeDriver: true,
        }).start();
      },
    }),
  ).current;

  useEffect(() => {
    if (!visible) return;
    setCaptainName(user?.name || "");
    setCity(user?.city || "");
    setErrors({});
    if (user) {
      void teamsApi
        .getMyTeams()
        .then((res) => setMyTeams(res.teams || []))
        .catch(() => {});
    }
  }, [visible, user]);

  const selectTeam = (t: MyTeamItem) => {
    triggerLightHaptic();
    setSelectedTeamId(t.id);
    setTeamName(t.name);
    if (t.city) setCity(t.city);
    if (t.captainName) setCaptainName(t.captainName);
    // Clear related errors
    setErrors((prev) => ({
      ...prev,
      teamName: undefined,
      captainName: t.captainName ? undefined : prev.captainName,
    }));
  };

  const clearSelectedTeam = () => {
    triggerLightHaptic();
    setSelectedTeamId("");
  };

  const validate = () => {
    const nextErrors: {
      teamName?: string;
      captainName?: string;
      captainPhone?: string;
    } = {};
    if (!teamName.trim()) {
      nextErrors.teamName = "Enter your team name";
    }
    if (!captainName.trim()) {
      nextErrors.captainName = "Enter the captain name";
    }
    if (!captainPhone.trim()) {
      nextErrors.captainPhone = "Enter captain phone number";
    } else if (!/^\d{10}$/.test(captainPhone.replace(/\D/g, ""))) {
      nextErrors.captainPhone = "Enter a valid 10-digit number";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (busy) return;
    if (!validate()) {
      triggerLightHaptic();
      return;
    }
    triggerLightHaptic();
    setBusy(true);
    try {
      const res = await tournamentsApi.registerTeamForTournament(tournamentId, {
        teamName: teamName.trim(),
        city: city.trim() || undefined,
        captainName: captainName.trim(),
        captainPhone: captainPhone.trim(),
        teamId: selectedTeamId || undefined,
        notes: notes.trim() || undefined,
      });
      showToast(res.message || "Team registration submitted!", "ok", 3500);
      onSubmitted?.();
      onClose();
    } catch (err) {
      showToast(
        extractApiError(err, "Could not submit team registration."),
        "err",
        3800,
      );
    } finally {
      setBusy(false);
    }
  };

  const danger = (colors as any).danger || (isDark ? "#FCA5A5" : "#DC2626");
  const dangerSoft =
    (colors as any).dangerSoft || (isDark ? "rgba(220,38,38,0.14)" : "#FEF2F2");
  const dangerBorder = (colors as any).dangerBorder || "rgba(220,38,38,0.4)";

  const canSubmit = useMemo(
    () => Boolean(teamName.trim() && captainName.trim() && captainPhone.trim()),
    [teamName, captainName, captainPhone],
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={dismissWithSlide}
      statusBarTranslucent
    >
      <Pressable
        style={[
          styles.backdrop,
          { backgroundColor: colors.overlay || "rgba(2,6,23,0.65)" },
        ]}
        onPress={dismissWithSlide}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.sheetWrap}
        >
          <Animated.View
            style={[
              styles.sheet,
              {
                height: sheetH,
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong || colors.border,
                transform: [{ translateY }],
              },
            ]}
          >
            {/* Handle + header (drag zone) */}
            <View {...panResponder.panHandlers} style={styles.headerZone}>
              <View style={styles.handleWrap}>
                <View
                  style={[
                    styles.handle,
                    { backgroundColor: colors.borderStrong || colors.border },
                  ]}
                />
              </View>

              <View
                style={[styles.header, { borderBottomColor: colors.border }]}
              >
                <View
                  style={[
                    styles.headerIcon,
                    { backgroundColor: colors.brandSoft },
                  ]}
                >
                  <Trophy size={18} color={colors.brand} strokeWidth={2.2} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text
                    style={[styles.title, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    Register Team
                  </Text>
                  <Text
                    style={[styles.subtitle, { color: colors.muted }]}
                    numberOfLines={1}
                  >
                    {tournamentName}
                  </Text>
                </View>
                <Pressable
                  disabled={busy}
                  onPress={dismissWithSlide}
                  style={[
                    styles.closeBtn,
                    { backgroundColor: colors.surfaceMuted },
                  ]}
                  hitSlop={10}
                  accessibilityLabel="Close"
                >
                  <X size={18} color={colors.muted} />
                </Pressable>
              </View>
            </View>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.body}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Quick fill from teams */}
              {myTeams.length > 0 ? (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Users size={14} color={colors.muted} strokeWidth={2.2} />
                    <Text
                      style={[styles.sectionLabel, { color: colors.muted }]}
                    >
                      QUICK FILL FROM MY TEAMS
                    </Text>
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.teamChipsRow}
                  >
                    {myTeams.map((t) => {
                      const active = selectedTeamId === t.id;
                      return (
                        <Pressable
                          key={t.id}
                          onPress={() =>
                            active ? clearSelectedTeam() : selectTeam(t)
                          }
                          style={({ pressed }) => [
                            styles.teamCard,
                            {
                              backgroundColor: active
                                ? colors.brandSoft
                                : colors.surfaceMuted,
                              borderColor: active
                                ? colors.brand
                                : colors.border,
                              opacity: pressed ? 0.85 : 1,
                            },
                          ]}
                          accessibilityLabel={`Select team ${t.name}`}
                        >
                          <TeamAvatar
                            name={t.name}
                            logoUrl={t.logoUrl}
                            size={32}
                          />
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <Text
                              style={[
                                styles.teamCardName,
                                { color: colors.text },
                              ]}
                              numberOfLines={1}
                            >
                              {t.name}
                            </Text>
                            {t.sportType ? (
                              <Text
                                style={[
                                  styles.teamCardSub,
                                  { color: colors.muted },
                                ]}
                                numberOfLines={1}
                              >
                                {t.sportType}
                              </Text>
                            ) : null}
                          </View>
                          {active ? (
                            <View
                              style={[
                                styles.teamCheck,
                                { backgroundColor: colors.brand },
                              ]}
                            >
                              <Check
                                size={12}
                                color="#FFFFFF"
                                strokeWidth={3}
                              />
                            </View>
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              ) : null}

              {/* Team Info Section */}
              <View style={styles.sectionHeader}>
                <Building2 size={14} color={colors.muted} strokeWidth={2.2} />
                <Text style={[styles.sectionLabel, { color: colors.muted }]}>
                  TEAM DETAILS
                </Text>
              </View>

              {/* Team Name */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  Team Name
                  <Text style={{ color: danger }}> *</Text>
                </Text>
                <TextInput
                  value={teamName}
                  onChangeText={(v) => {
                    setTeamName(v);
                    if (errors.teamName)
                      setErrors((p) => ({ ...p, teamName: undefined }));
                  }}
                  placeholder="e.g., Royal Challengers XI"
                  placeholderTextColor={colors.muted}
                  style={[
                    styles.input,
                    {
                      color: colors.text,
                      backgroundColor: colors.inputBg || colors.bg,
                      borderColor: errors.teamName ? danger : colors.border,
                    },
                  ]}
                  accessibilityLabel="Team name"
                />
                {errors.teamName ? (
                  <View style={styles.errorRow}>
                    <AlertCircle size={12} color={danger} />
                    <Text style={[styles.errorText, { color: danger }]}>
                      {errors.teamName}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Captain Name */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  Captain Name
                  <Text style={{ color: danger }}> *</Text>
                </Text>
                <View style={styles.inputWithIcon}>
                  <User
                    size={15}
                    color={colors.muted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    value={captainName}
                    onChangeText={(v) => {
                      setCaptainName(v);
                      if (errors.captainName)
                        setErrors((p) => ({ ...p, captainName: undefined }));
                    }}
                    placeholder="Captain full name"
                    placeholderTextColor={colors.muted}
                    style={[
                      styles.input,
                      styles.inputWithIconPadding,
                      {
                        color: colors.text,
                        backgroundColor: colors.inputBg || colors.bg,
                        borderColor: errors.captainName
                          ? danger
                          : colors.border,
                      },
                    ]}
                    accessibilityLabel="Captain name"
                  />
                </View>
                {errors.captainName ? (
                  <View style={styles.errorRow}>
                    <AlertCircle size={12} color={danger} />
                    <Text style={[styles.errorText, { color: danger }]}>
                      {errors.captainName}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Captain Phone */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  Captain Phone
                  <Text style={{ color: danger }}> *</Text>
                </Text>
                <View style={styles.inputWithIcon}>
                  <Phone
                    size={15}
                    color={colors.muted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    value={captainPhone}
                    onChangeText={(v) => {
                      setCaptainPhone(v);
                      if (errors.captainPhone)
                        setErrors((p) => ({ ...p, captainPhone: undefined }));
                    }}
                    placeholder="10-digit mobile number"
                    placeholderTextColor={colors.muted}
                    keyboardType="phone-pad"
                    maxLength={15}
                    style={[
                      styles.input,
                      styles.inputWithIconPadding,
                      {
                        color: colors.text,
                        backgroundColor: colors.inputBg || colors.bg,
                        borderColor: errors.captainPhone
                          ? danger
                          : colors.border,
                      },
                    ]}
                    accessibilityLabel="Captain phone number"
                  />
                </View>
                {errors.captainPhone ? (
                  <View style={styles.errorRow}>
                    <AlertCircle size={12} color={danger} />
                    <Text style={[styles.errorText, { color: danger }]}>
                      {errors.captainPhone}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* City */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  City{" "}
                  <Text style={{ color: colors.muted, fontWeight: "500" }}>
                    (optional)
                  </Text>
                </Text>
                <View style={styles.inputWithIcon}>
                  <MapPin
                    size={15}
                    color={colors.muted}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    value={city}
                    onChangeText={setCity}
                    placeholder="City / District"
                    placeholderTextColor={colors.muted}
                    style={[
                      styles.input,
                      styles.inputWithIconPadding,
                      {
                        color: colors.text,
                        backgroundColor: colors.inputBg || colors.bg,
                        borderColor: colors.border,
                      },
                    ]}
                    accessibilityLabel="City"
                  />
                </View>
              </View>

              {/* Notes */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.textBody }]}>
                  Notes{" "}
                  <Text style={{ color: colors.muted, fontWeight: "500" }}>
                    (optional)
                  </Text>
                </Text>
                <View style={styles.textareaWrap}>
                  <MessageSquare
                    size={15}
                    color={colors.muted}
                    style={[styles.inputIcon, { top: 13 }]}
                  />
                  <TextInput
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="Any message for the organizer..."
                    placeholderTextColor={colors.muted}
                    multiline
                    style={[
                      styles.input,
                      styles.textarea,
                      {
                        color: colors.text,
                        backgroundColor: colors.inputBg || colors.bg,
                        borderColor: colors.border,
                      },
                    ]}
                    accessibilityLabel="Notes"
                  />
                </View>
              </View>

              <View style={{ height: 20 }} />
            </ScrollView>

            {/* Sticky footer */}
            <View
              style={[
                styles.footer,
                {
                  borderTopColor: colors.border,
                  backgroundColor: colors.surface,
                },
              ]}
            >
              <Pressable
                disabled={busy}
                onPress={dismissWithSlide}
                style={({ pressed }) => [
                  styles.cancelBtn,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                    opacity: busy ? 0.5 : pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={[styles.cancelText, { color: colors.text }]}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={() => void handleSubmit()}
                disabled={busy}
                style={({ pressed }) => [
                  styles.submitBtn,
                  {
                    backgroundColor: colors.brand,
                    opacity: busy ? 0.7 : pressed ? 0.9 : 1,
                  },
                ]}
                accessibilityLabel="Submit team registration"
              >
                {busy ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Check size={16} color="#FFFFFF" strokeWidth={2.6} />
                    <Text style={styles.submitText}>Submit Registration</Text>
                  </>
                )}
              </Pressable>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheetWrap: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    overflow: "hidden",
  },
  headerZone: {
    flexShrink: 0,
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 46,
    height: 5,
    borderRadius: 3,
  },

  /* Header */
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  title: {
    fontSize: 16.5,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
  subtitle: {
    fontSize: 11.5,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  /* Scroll */
  scroll: {
    flex: 1,
  },
  body: {
    padding: 16,
    paddingBottom: 20,
    gap: 14,
  },

  /* Section header */
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 4,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.6,
  },

  /* Team chips */
  teamChipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  teamCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
    paddingRight: 10,
    borderRadius: 12,
    borderWidth: 1,
    minWidth: 160,
    maxWidth: 220,
  },
  teamCardName: {
    fontSize: 13,
    fontWeight: "700",
  },
  teamCardSub: {
    fontSize: 11,
    marginTop: 1,
  },
  teamCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  /* Fields */
  field: {
    gap: 7,
  },
  label: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
  },
  inputWithIcon: {
    position: "relative",
    justifyContent: "center",
  },
  inputIcon: {
    position: "absolute",
    left: 12,
    zIndex: 2,
  },
  inputWithIconPadding: {
    paddingLeft: 36,
  },
  textareaWrap: {
    position: "relative",
  },
  textarea: {
    minHeight: 80,
    textAlignVertical: "top",
    paddingLeft: 36,
    paddingTop: 11,
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  errorText: {
    fontSize: 11.5,
    fontWeight: "600",
    flex: 1,
  },

  /* Footer */
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexShrink: 0,
  },
  cancelBtn: {
    height: 46,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  submitBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  submitText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "800",
    letterSpacing: 0.1,
  },
});
