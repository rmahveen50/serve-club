import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '../store';
import { addTournament } from '../store/tournamentSlice';
import { saveTournament } from '../services/storage';
import { Tournament } from '../types';
import uuid from 'react-native-uuid';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

type CreateTournamentScreenProps = NativeStackScreenProps<
  any,
  'CreateTournament'
>;

const SPORTS = [
  { label: 'Throwball', value: 'throwball' },
  { label: 'Volleyball', value: 'volleyball' },
  { label: 'Badminton', value: 'badminton' },
];

const FORMATS = [
  { label: 'Round Robin', value: 'round-robin' },
  { label: 'Knockout', value: 'knockout' },
];

const SETS_OPTIONS = [
  { label: 'Best of 1', value: 1 },
  { label: 'Best of 3', value: 3 },
  { label: 'Best of 5', value: 5 },
];

interface Picker {
  visible: boolean;
  options: any[];
  key: string;
}

export default function CreateTournamentScreen({
  navigation,
}: CreateTournamentScreenProps) {
  const dispatch = useDispatch<AppDispatch>();

  const [name, setName] = useState('');
  const [sport, setSport] = useState('throwball');
  const [format, setFormat] = useState('round-robin');
  const [setsPerMatch, setSetsPerMatch] = useState(3);
  const [pointsPerSet, setPointsPerSet] = useState('21');

  const [picker, setPicker] = useState<Picker>({
    visible: false,
    options: [],
    key: '',
  });

  const openPicker = (key: string, options: any[]) => {
    setPicker({ visible: true, key, options });
  };

  const selectPickerOption = (value: any) => {
    if (picker.key === 'sport') setSport(value);
    else if (picker.key === 'format') setFormat(value);
    else if (picker.key === 'sets') setSetsPerMatch(value);

    setPicker({ visible: false, options: [], key: '' });
  };

  const handleCreateTournament = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a tournament name');
      return;
    }

    if (!pointsPerSet.trim() || isNaN(Number(pointsPerSet))) {
      Alert.alert('Error', 'Please enter valid points per set');
      return;
    }

    const tournament: Tournament = {
      id: String(uuid.v4()),
      name: name.trim(),
      sport: sport as any,
      format: format as any,
      setsPerMatch,
      pointsPerSet: Number(pointsPerSet),
      createdAt: new Date().toISOString(),
      teams: [],
      matches: [],
    };

    try {
      dispatch(addTournament(tournament));
      await saveTournament(tournament);
      Alert.alert('Success', 'Tournament created successfully!', [
        {
          text: 'OK',
          onPress: () => {
            navigation.replace('TournamentDetail', {
              tournamentId: tournament.id,
            });
          },
        },
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to create tournament');
    }
  };

  const getDisplayValue = (key: string): string => {
    if (key === 'sport')
      return SPORTS.find((s) => s.value === sport)?.label || 'Select';
    if (key === 'format')
      return FORMATS.find((f) => f.value === format)?.label || 'Select';
    if (key === 'sets')
      return SETS_OPTIONS.find((s) => s.value === setsPerMatch)?.label ||
        'Select';
    return 'Select';
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
        <Text style={styles.label}>Tournament name</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Summer Open 2025"
          value={name}
          onChangeText={setName}
          placeholderTextColor="#ccc"
        />

        <Text style={styles.label}>Sport</Text>
        <TouchableOpacity
          style={styles.picker}
          onPress={() => openPicker('sport', SPORTS)}
        >
          <Text style={styles.pickerText}>{getDisplayValue('sport')}</Text>
          <Text style={styles.pickerArrow}>▼</Text>
        </TouchableOpacity>

        <Text style={styles.label}>Format</Text>
        <TouchableOpacity
          style={styles.picker}
          onPress={() => openPicker('format', FORMATS)}
        >
          <Text style={styles.pickerText}>{getDisplayValue('format')}</Text>
          <Text style={styles.pickerArrow}>▼</Text>
        </TouchableOpacity>

        <Text style={styles.label}>Sets per match</Text>
        <TouchableOpacity
          style={styles.picker}
          onPress={() => openPicker('sets', SETS_OPTIONS)}
        >
          <Text style={styles.pickerText}>{getDisplayValue('sets')}</Text>
          <Text style={styles.pickerArrow}>▼</Text>
        </TouchableOpacity>

        <Text style={styles.label}>Points per set</Text>
        <TextInput
          style={styles.input}
          placeholder="21"
          value={pointsPerSet}
          onChangeText={setPointsPerSet}
          keyboardType="number-pad"
          placeholderTextColor="#ccc"
        />
      </ScrollView>

      <TouchableOpacity
        style={styles.createButton}
        onPress={handleCreateTournament}
      >
        <Text style={styles.createButtonText}>Create tournament</Text>
      </TouchableOpacity>

      <Modal visible={picker.visible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <TouchableOpacity
                onPress={() =>
                  setPicker({ visible: false, options: [], key: '' })
                }
              >
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Select</Text>
              <View style={{ width: 30 }} />
            </View>

            <FlatList
              data={picker.options}
              keyExtractor={(item) => String(item.value)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={() => selectPickerOption(item.value)}
                >
                  <Text style={styles.modalOptionText}>{item.label}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  form: {
    flex: 1,
    padding: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginTop: 20,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#333',
  },
  picker: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickerText: {
    fontSize: 14,
    color: '#333',
  },
  pickerArrow: {
    fontSize: 12,
    color: '#999',
  },
  createButton: {
    margin: 20,
    marginTop: 10,
    backgroundColor: '#2d5016',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  modalClose: {
    fontSize: 24,
    color: '#999',
  },
  modalOption: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalOptionText: {
    fontSize: 14,
    color: '#333',
  },
});
