import React from 'react';
import {Image, Platform, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {Camera, Download, RotateCcw, Upload} from 'lucide-react-native';
import type {AppData} from '../domain/types';

// Profile screen: avatar picker, name/bio inputs, storage status, export, import, and reset.
type Props = {
  data: AppData;
  busy: boolean;
  onPickAvatar: () => void;
  onChangeName: (v: string) => void;
  onChangeBio: (v: string) => void;
  onExport: () => void;
  onImport: () => void;
  onReset: () => void;
};

export function ProfileScreen({data, busy, onPickAvatar, onChangeName, onChangeBio, onExport, onImport, onReset}: Props) {
  return (
    <>
      <View className="mb-4">
        <Text className="font-sans-bold text-2xl leading-8 text-[#1C1D1B]">Profile & Data</Text>
        <Text className="font-sans mt-1 text-xs leading-5 text-[#6B6D67]">Your information stays on this device</Text>
      </View>
      <View className="mb-4 rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-sm">
        <TouchableOpacity onPress={onPickAvatar} className="my-2 self-center overflow-hidden rounded-full">
          <Image
            source={data.profile.avatarUri ? {uri: data.profile.avatarUri} : require('../../assets/original-profile-avatar.jpg')}
            resizeMode="cover"
            style={{width: 80, height: 80, borderRadius: 40, borderWidth: 1, borderColor: '#E5E2DC'}}
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={onPickAvatar} className="flex-row items-center justify-center gap-1.5 py-2">
          <Camera size={14} strokeWidth={2} color="#4A6B53" />
          <Text className="font-sans-bold text-xs text-[#4A6B53]">Choose profile photo</Text>
        </TouchableOpacity>
        <Text className="font-sans-extrabold mb-1 mt-2 text-[10px] text-[#6B6D67]">DISPLAY NAME</Text>
        <TextInput
          className="font-sans my-1.5 rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] p-3 leading-5 text-[#1C1D1B]"
          value={data.profile.name}
          onChangeText={onChangeName}
        />
        <Text className="font-sans-extrabold mb-1 mt-2 text-[10px] text-[#6B6D67]">BIO</Text>
        <TextInput
          className="font-sans my-1.5 h-[84px] rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] p-3 leading-5 text-[#1C1D1B]"
          multiline
          value={data.profile.bio}
          onChangeText={onChangeBio}
        />
        <Text className="font-sans mt-1 text-[11px] leading-4 text-[#6B6D67]">
          Local database: {Platform.OS === 'web' ? 'Browser Storage' : 'SQLite'} · {busy ? 'Saving…' : 'Saved'}
        </Text>
      </View>
      <TouchableOpacity
        className="mb-3 flex-row items-center justify-center gap-2 rounded-2xl bg-[#242824] py-3.5 shadow-sm active:opacity-90"
        onPress={onExport}>
        <Download size={16} strokeWidth={2.2} color="#FFFFFF" />
        <Text className="font-sans-extrabold text-white">Export backup JSON</Text>
      </TouchableOpacity>
      <TouchableOpacity
        className="mb-3 flex-row items-center justify-center gap-2 rounded-2xl border border-[#E5E2DC] bg-[#EFECE6] py-3.5 active:opacity-90"
        onPress={onImport}>
        <Upload size={16} strokeWidth={2.2} color="#1C1D1B" />
        <Text className="font-sans-extrabold text-[#1C1D1B]">Import backup JSON</Text>
      </TouchableOpacity>
      <TouchableOpacity
        className="my-2 flex-row items-center justify-center gap-2 rounded-2xl border border-[#EAC9C5] bg-[#F9EBE9] p-3.5 active:opacity-90"
        onPress={onReset}>
        <RotateCcw size={15} strokeWidth={2.2} color="#A8443A" />
        <Text className="font-sans-extrabold text-[#A8443A]">Reset local data</Text>
      </TouchableOpacity>
    </>
  );
}
