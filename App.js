import React, { useMemo, useState } from 'react';
import {
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { analyzeNote, countWords } from './src/lib/notesEngine';
import { generateAiNote } from './src/lib/openRouter';

const heroImage =
  'https://images.pexels.com/photos/6177605/pexels-photo-6177605.jpeg?auto=compress&cs=tinysrgb&w=1200';

const sampleNote = `Planning sync notes.

Maya will send the launch checklist by Friday and flag anything blocked. I need to review the pricing page today, then ask Omar for updated product screenshots before the design review. We should follow up with sales on Monday about beta feedback and decide whether the onboarding email needs a shorter first paragraph. Priya can book a customer call for next week.`;

const emptyResult = {
  summary: 'Generate a note to see a clean summary here.',
  actionItems: [],
  stats: {
    words: 0,
    characters: 0,
    highPriority: 0,
  },
};

export default function App() {
  const [draft, setDraft] = useState('');
  const [result, setResult] = useState(emptyResult);
  const [savedNotes, setSavedNotes] = useState([]);
  const [selectedMode, setSelectedMode] = useState('Meeting');
  const [apiKey, setApiKey] = useState(process.env.EXPO_PUBLIC_OPENROUTER_API_KEY || '');
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const draftWords = useMemo(() => countWords(draft), [draft]);
  const hasDraft = draft.trim().length > 0;
  const hasApiKey = apiKey.trim().length > 0;

  async function generateNote() {
    if (!hasDraft || isGenerating) return;

    setIsGenerating(true);
    setStatusMessage(hasApiKey ? 'Using OpenRouter AI...' : 'Using local organizer. Add an OpenRouter key for AI.');

    try {
      const nextResult = await generateAiNote({
        text: draft,
        mode: selectedMode,
        apiKey,
      });
      commitResult(nextResult);
      setStatusMessage(hasApiKey ? 'AI note generated.' : 'Local note generated.');
    } catch (error) {
      const fallback = analyzeNote(draft);
      commitResult(fallback);
      setStatusMessage(`${error.message} Local organizer used instead.`);
    } finally {
      setIsGenerating(false);
    }
  }

  function commitResult(nextResult) {
    setResult(nextResult);
    setSavedNotes(previous => [
      {
        id: `${Date.now()}`,
        title: nextResult.summary,
        body: draft,
        result: nextResult,
        mode: selectedMode,
        createdAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
      ...previous,
    ].slice(0, 5));
  }

  function loadSavedNote(note) {
    setDraft(note.body);
    setResult(note.result);
    setSelectedMode(note.mode);
  }

  function clearAll() {
    setDraft('');
    setResult(emptyResult);
    setStatusMessage('');
  }

  const highCount = result.stats.highPriority;
  const totalTasks = result.actionItems.length;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <View style={styles.brandMark}>
                <Text style={styles.brandLetter}>B</Text>
              </View>
              <View style={styles.brandText}>
              <Text style={styles.appName}>Broca AI Notes</Text>
                <Text style={styles.appTagline}>
                  {hasApiKey ? 'OpenRouter AI connected.' : 'Add an OpenRouter key for live AI.'}
                </Text>
              </View>
            </View>
            <Pressable style={styles.smallButton} onPress={() => setDraft(sampleNote)}>
              <Text style={styles.smallButtonText}>Sample</Text>
            </Pressable>
          </View>

          <ImageBackground source={{ uri: heroImage }} imageStyle={styles.heroImage} style={styles.hero}>
            <View style={styles.heroOverlay}>
              <Text style={styles.heroLabel}>Smart workspace</Text>
              <Text style={styles.heroTitle}>Notes that become decisions.</Text>
              <Text style={styles.heroCopy}>
                Draft a note, run OpenRouter AI, and review priorities before the meeting ends.
              </Text>
            </View>
          </ImageBackground>

          <View style={styles.panel}>
            <View style={styles.panelHeader}>
              <View>
                <Text style={styles.eyebrow}>AI connection</Text>
                <Text style={styles.panelTitle}>OpenRouter</Text>
              </View>
              <View style={[styles.connectionDot, hasApiKey && styles.connectionDotActive]} />
            </View>
            <TextInput
              value={apiKey}
              onChangeText={setApiKey}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="OpenRouter API key"
              placeholderTextColor="#89919b"
              style={styles.keyInput}
            />
            <Text style={styles.keyHint}>
              The key is used from this device for local testing. Use a backend proxy before shipping.
            </Text>
          </View>

          <View style={styles.modeRow}>
            {['Meeting', 'Personal', 'Project'].map(mode => (
              <Pressable
                key={mode}
                style={[styles.modePill, selectedMode === mode && styles.modePillActive]}
                onPress={() => setSelectedMode(mode)}
              >
                <Text style={[styles.modeText, selectedMode === mode && styles.modeTextActive]}>
                  {mode}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.metricsRow}>
            <Metric label="Words" value={draftWords} tone="green" />
            <Metric label="Tasks" value={totalTasks} tone="blue" />
            <Metric label="High" value={highCount} tone="coral" />
          </View>

          <View style={styles.panel}>
            <View style={styles.panelHeader}>
              <View>
                <Text style={styles.eyebrow}>Composer</Text>
                <Text style={styles.panelTitle}>Raw note</Text>
              </View>
              <Pressable style={styles.clearButton} onPress={clearAll}>
                <Text style={styles.clearButtonText}>Clear</Text>
              </Pressable>
            </View>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              multiline
              textAlignVertical="top"
              placeholder="Paste meeting notes, a task dump, or a rough transcript..."
              placeholderTextColor="#89919b"
              style={styles.input}
            />
            <Pressable
              style={[styles.primaryButton, (!hasDraft || isGenerating) && styles.disabledButton]}
              onPress={generateNote}
              disabled={!hasDraft || isGenerating}
            >
              <Text style={styles.primaryButtonText}>
                {isGenerating ? 'Generating...' : 'Generate AI Notes'}
              </Text>
            </Pressable>
            {statusMessage ? <Text style={styles.statusText}>{statusMessage}</Text> : null}
          </View>

          <View style={styles.panel}>
            <View style={styles.panelHeader}>
              <View>
                <Text style={styles.eyebrow}>Output</Text>
                <Text style={styles.panelTitle}>Summary</Text>
              </View>
            </View>
            <Text style={styles.summaryText}>{result.summary}</Text>
          </View>

          <View style={styles.panel}>
            <View style={styles.panelHeader}>
              <View>
                <Text style={styles.eyebrow}>Action list</Text>
                <Text style={styles.panelTitle}>{totalTasks || 'No'} tasks found</Text>
              </View>
            </View>
            {result.actionItems.length ? (
              result.actionItems.map(item => <ActionItem key={item.id} item={item} />)
            ) : (
              <Text style={styles.emptyText}>
                Add phrases like "I need to", "Maya will", or "follow up" to create action items.
              </Text>
            )}
          </View>

          <View style={styles.panel}>
            <View style={styles.panelHeader}>
              <View>
                <Text style={styles.eyebrow}>Recent</Text>
                <Text style={styles.panelTitle}>Saved in session</Text>
              </View>
            </View>
            {savedNotes.length ? (
              savedNotes.map(note => (
                <Pressable key={note.id} style={styles.savedNote} onPress={() => loadSavedNote(note)}>
                  <Text style={styles.savedTitle} numberOfLines={2}>{note.title}</Text>
                  <Text style={styles.savedMeta}>{note.mode} · {note.createdAt}</Text>
                </Pressable>
              ))
            ) : (
              <Text style={styles.emptyText}>Generated notes will stay here while the app is open.</Text>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Metric({ label, value, tone }) {
  return (
    <View style={[styles.metric, styles[`metric_${tone}`]]}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function ActionItem({ item }) {
  return (
    <View style={styles.actionItem}>
      <View style={styles.actionTop}>
        <Text style={styles.actionTitle}>{item.title}</Text>
        <View style={[styles.priorityPill, styles[`priority_${item.priority}`]]}>
          <Text style={styles.priorityText}>{item.priority}</Text>
        </View>
      </View>
      <Text style={styles.actionDescription}>{item.description}</Text>
      <View style={styles.chipRow}>
        {item.owner ? <Chip label={`Owner: ${item.owner}`} /> : null}
        {item.deadline ? <Chip label={`Due: ${item.deadline}`} /> : null}
      </View>
    </View>
  );
}

function Chip({ label }) {
  return (
    <View style={styles.chip}>
      <Text style={styles.chipText}>{label}</Text>
    </View>
  );
}

const shadow = Platform.select({
  ios: {
    shadowColor: '#1d2630',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  android: {
    elevation: 3,
  },
  default: {},
});

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#f6f7fb',
  },
  keyboardView: {
    flex: 1,
  },
  screen: {
    padding: 18,
    paddingBottom: 34,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandMark: {
    width: 44,
    height: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111318',
  },
  brandLetter: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
  },
  brandText: {
    flex: 1,
  },
  appName: {
    color: '#111318',
    fontSize: 21,
    fontWeight: '900',
  },
  appTagline: {
    color: '#626a74',
    fontSize: 13,
    marginTop: 2,
  },
  smallButton: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e4f2ed',
  },
  smallButtonText: {
    color: '#0f5f57',
    fontSize: 13,
    fontWeight: '900',
  },
  hero: {
    minHeight: 210,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderRadius: 8,
    backgroundColor: '#111318',
    ...shadow,
  },
  heroImage: {
    borderRadius: 8,
  },
  heroOverlay: {
    padding: 18,
    backgroundColor: 'rgba(17, 19, 24, 0.58)',
  },
  heroLabel: {
    color: '#c8eee4',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: '#ffffff',
    fontSize: 26,
    lineHeight: 31,
    fontWeight: '900',
    marginTop: 5,
  },
  heroCopy: {
    color: '#eef6f3',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    padding: 5,
    borderRadius: 8,
    backgroundColor: '#e9edf3',
  },
  modePill: {
    flex: 1,
    minHeight: 42,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modePillActive: {
    backgroundColor: '#ffffff',
  },
  modeText: {
    color: '#626a74',
    fontWeight: '800',
  },
  modeTextActive: {
    color: '#14796f',
  },
  connectionDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#d85c47',
  },
  connectionDotActive: {
    backgroundColor: '#14796f',
  },
  keyInput: {
    minHeight: 50,
    margin: 16,
    marginBottom: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d9dee7',
    color: '#111318',
    fontSize: 15,
    backgroundColor: '#ffffff',
  },
  keyHint: {
    color: '#626a74',
    fontSize: 13,
    lineHeight: 19,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metric: {
    flex: 1,
    minHeight: 82,
    borderRadius: 8,
    padding: 13,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#d9dee7',
    backgroundColor: '#ffffff',
  },
  metric_green: {
    borderColor: '#b9dfd5',
    backgroundColor: '#eef7f2',
  },
  metric_blue: {
    borderColor: '#c6d6f0',
    backgroundColor: '#eef4ff',
  },
  metric_coral: {
    borderColor: '#f1c4b9',
    backgroundColor: '#fff1ed',
  },
  metricValue: {
    color: '#111318',
    fontSize: 25,
    fontWeight: '900',
  },
  metricLabel: {
    color: '#626a74',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  panel: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d9dee7',
    backgroundColor: '#ffffff',
    overflow: 'hidden',
    ...shadow,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#d9dee7',
    backgroundColor: '#fbfcfd',
  },
  eyebrow: {
    color: '#14796f',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  panelTitle: {
    color: '#111318',
    fontSize: 18,
    fontWeight: '900',
    marginTop: 2,
  },
  clearButton: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f2f5',
  },
  clearButtonText: {
    color: '#626a74',
    fontSize: 13,
    fontWeight: '900',
  },
  input: {
    minHeight: 210,
    padding: 16,
    color: '#111318',
    fontSize: 16,
    lineHeight: 24,
    backgroundColor: '#ffffff',
  },
  primaryButton: {
    minHeight: 52,
    margin: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#14796f',
  },
  disabledButton: {
    opacity: 0.45,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
  },
  statusText: {
    color: '#626a74',
    fontSize: 13,
    lineHeight: 19,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  summaryText: {
    padding: 16,
    color: '#243532',
    fontSize: 16,
    lineHeight: 24,
    backgroundColor: '#eef7f2',
  },
  emptyText: {
    padding: 16,
    color: '#626a74',
    fontSize: 15,
    lineHeight: 22,
  },
  actionItem: {
    margin: 12,
    marginBottom: 0,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d9dee7',
    backgroundColor: '#fbfcfd',
  },
  actionTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  actionTitle: {
    flex: 1,
    color: '#111318',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '900',
  },
  actionDescription: {
    color: '#626a74',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
  priorityPill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  priority_high: {
    backgroundColor: '#ffe7df',
  },
  priority_medium: {
    backgroundColor: '#fff2c8',
  },
  priority_low: {
    backgroundColor: '#daf3e7',
  },
  priorityText: {
    color: '#111318',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'capitalize',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#eef1f5',
  },
  chipText: {
    color: '#626a74',
    fontSize: 12,
    fontWeight: '800',
  },
  savedNote: {
    margin: 12,
    marginBottom: 0,
    padding: 13,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d9dee7',
    backgroundColor: '#fbfcfd',
  },
  savedTitle: {
    color: '#111318',
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '900',
  },
  savedMeta: {
    color: '#626a74',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 5,
  },
});
