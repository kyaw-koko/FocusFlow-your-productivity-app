import React from 'react';
import {Image, Text, TouchableOpacity, useWindowDimensions, View} from 'react-native';
import Svg, {Circle, Line, Path} from 'react-native-svg';
import type {AppData} from '../domain/types';

// App header showing the FocusFlow bullseye-arrow logo and responsive profile trigger.
type Props = {
  data: AppData;
  onPressProfile: () => void;
};

function FocusFlowLogo() {
  return (
    <View
      className="items-center justify-center rounded-xl bg-[#242824]"
      style={{width: 36, height: 36}}>
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Circle cx={11} cy={13} r={8.25} stroke="#F7F6F2" strokeWidth={1.75} />
        <Circle cx={11} cy={13} r={4.75} stroke="#C7D8CB" strokeWidth={1.6} />
        <Circle cx={11} cy={13} r={1.8} fill="#6F9679" />
        <Line x1={20.5} y1={3.5} x2={11.8} y2={12.2} stroke="#F7F6F2" strokeWidth={1.9} strokeLinecap="round" />
        <Path d="M17.5 3.5H20.5V6.5" stroke="#C7D8CB" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M11.3 10.6L11.2 12.8L13.4 12.7" stroke="#F7F6F2" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

export function Header({data, onPressProfile}: Props) {
  const {width} = useWindowDimensions();
  const isWide = width >= 640;

  return (
    <View className="w-full border-b border-[#E5E2DC] bg-white px-4 py-3">
      <View className="mx-auto w-full max-w-5xl flex-row items-center justify-between gap-3">
        <View className="min-w-0 flex-1 flex-row items-center gap-2.5 pr-2">
          <FocusFlowLogo />
          <View className="min-w-0 flex-1">
            <Text className="font-sans-extrabold text-xl tracking-tight text-[#1C1D1B]">FocusFlow</Text>
            <Text numberOfLines={1} className="font-myanmar mt-0.5 py-0.5 text-[11px] leading-5 text-[#6B6D67]">
              Your Productivity App
            </Text>
          </View>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Open profile and data settings"
          onPress={onPressProfile}
          className={
            isWide
              ? 'max-w-[52%] shrink-0 flex-row items-center gap-2 rounded-full border border-[#E5E2DC] bg-[#EFECE6] py-1 pl-1.5 pr-3 active:opacity-80'
              : 'shrink-0 rounded-full active:opacity-80'
          }>
          <View className="relative shrink-0" style={{width: 36, height: 36}}>
            <Image
              source={
                data.profile.avatarUri ? {uri: data.profile.avatarUri} : require('./../../assets/original-profile-avatar.jpg')
              }
              resizeMode="cover"
              style={{width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: '#E5E2DC'}}
            />
            <View className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#4A6B53]" />
          </View>
          {isWide && (
            <View className="min-w-0 shrink">
              <Text numberOfLines={1} className="font-sans-bold text-xs leading-4 text-[#1C1D1B]">
                {data.profile.name || 'Kyaw Swar'}
              </Text>
              <Text numberOfLines={1} className="font-sans text-[10px] leading-4 text-[#6B6D67]">
                {data.profile.bio || 'Focus & Consistency'}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
