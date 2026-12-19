import { useState, useRef, useCallback } from 'react';
import Image from 'next/image';
import radioImg from '../images/radio/radio.png';
import radioOnImg from '../images/radio/radio_on.png';
import radioKnobImg from '../images/radio/radio_knob.png';
import radioKnobOnImg from '../images/radio/radio_knob_on.png';
import {
	StyledRadioBody,
	FreqIndicator,
	PowerButton,
	StyledDialContainer,
	StyledRangeInput,
	VideoContainer,
} from './styles/Radio.styled';

const getDegreeChange = function (previous, current) {
	const prev = previous % 360;
	const cur = current % 360;
	let degreeChange;
	if (prev > 270 && cur < 90) {
		degreeChange = 360 - prev + cur;
	} else if (prev < 90 && cur > 270) {
		degreeChange = -1 * (360 - cur + prev);
	} else {
		degreeChange = cur - prev;
	}
	return degreeChange;
};

const RadioBody = function ({ powerOn, ...props }) {
	return (
		<StyledRadioBody
			{...props}
			className={powerOn ? 'power-on' : 'power-off'}
		/>
	);
};

const DialContainer = function ({ innerRef, dialDegrees, ...props }) {
	return (
		<StyledDialContainer
			id='radio__dial'
			style={{ transform: `rotate(${dialDegrees}deg)` }}
			ref={innerRef}
			{...props}
		/>
	);
};

export default function Radio({ sizes }) {
	const divEl = useRef();
	const dragAngle = useRef(null);
	const dialDegreesRef = useRef(0);
	const [dialDegrees, setDialDegrees] = useState(0);
	const dialMin = -720;
	const dialMax = 720;
	/* Frequency controls */
	const [freq, setFreq] = useState(1120);
	const [currentAudio, setCurrentAudio] = useState();
	const [powerOn, setPowerOn] = useState(false);
	const freqMin = 520;
	const freqMax = 1710;
	const freqStep = 10;

	const handleFreqInputChange = useCallback(
		(freq, isPowerOn, updateDial) => {
			setFreq(freq);
			console.log(freq);
			if (updateDial) {
				const rotation = Math.round(
					normalizeFromTo(freq, freqMax, freqMin, dialMax, dialMin)
				);
				console.log(`updating dial to ${rotation}`);
				dialDegreesRef.current = rotation;
				setDialDegrees(rotation);
			}
			const selectedAudio = document.getElementById(freq + 'am');
			const radioStatic = document.getElementById('static');
			if (selectedAudio) {
				radioStatic.pause();
				radioStatic.classList.remove('playing');
				if (isPowerOn && !selectedAudio.classList.contains('playing')) {
					// selectedAudio.load();
					selectedAudio.play();
					selectedAudio.classList.add('playing');
				}
				setCurrentAudio(selectedAudio);
			} else {
				setCurrentAudio(radioStatic);
				if (currentAudio) {
					currentAudio.pause();
					currentAudio.classList.remove('playing');
				}
				if (isPowerOn && !radioStatic.classList.contains('playing')) {
					// radioStatic.load();
					radioStatic.play();
					radioStatic.classList.add('playing');
				}
			}
		},
		[currentAudio, dialMin]
	);

	function normalizeFromTo(value, fromMax, fromMin, toMax, toMin) {
		const fromPercent = (Number(value) - fromMin) / (fromMax - fromMin);
		return toMin + fromPercent * (toMax - toMin);
	}

	function pointerAngle(event) {
		const box = divEl.current.getBoundingClientRect();
		return (
			(180 / Math.PI) *
			Math.atan2(
				event.clientY - (box.top + box.height / 2),
				event.clientX - (box.left + box.width / 2)
			)
		);
	}

	function moveDial(event) {
		if (dragAngle.current === null) return;
		const angle = pointerAngle(event);
		const delta = getDegreeChange(dragAngle.current + 360, angle + 360);
		const degrees = Math.min(
			dialMax,
			Math.max(dialMin, dialDegreesRef.current + delta)
		);
		dragAngle.current = angle;
		dialDegreesRef.current = degrees;
		setDialDegrees(degrees);
		const newFreq = normalizeFromTo(
			degrees,
			dialMax,
			dialMin,
			freqMax,
			freqMin
		);
		handleFreqInputChange(
			Math.ceil(newFreq / freqStep) * freqStep,
			powerOn,
			false
		);
	}

	function togglePower() {
		const isPowerOn = !powerOn;
		setPowerOn(isPowerOn);
		if (isPowerOn) {
			handleFreqInputChange(freq, isPowerOn, false);
		} else if (currentAudio) {
			currentAudio.pause();
		}
	}

	return (
		<>
			<RadioBody id='radio' powerOn={powerOn}>
				<PowerButton
					type='button'
					aria-label={powerOn ? 'Turn radio off' : 'Turn radio on'}
					aria-pressed={powerOn}
					onClick={togglePower}
				/>
				<Image
					src={radioImg}
					alt='Radio'
					fill
					style={{ objectFit: 'cover', objectPosition: 'bottom' }}
					sizes={sizes}
					placeholder='blur'
				/>
				<Image
					className='lights'
					src={radioOnImg}
					alt='Radio'
					fill
					style={{ objectFit: 'cover', objectPosition: 'bottom' }}
					sizes={sizes}
					placeholder='blur'
				/>
				<FreqIndicator>
					<StyledRangeInput
						type='range'
						aria-label='Radio frequency'
						min={freqMin}
						max={freqMax}
						step={freqStep}
						value={freq}
						onChange={(e) => {
							e.preventDefault();
							handleFreqInputChange(e.target.value, powerOn, true);
						}}
					/>
				</FreqIndicator>
				<DialContainer
					innerRef={divEl}
					dialDegrees={dialDegrees}
					onMouseDown={(event) => {
						event.preventDefault();
						dragAngle.current = pointerAngle(event);
					}}
					onMouseMove={moveDial}
					onMouseLeave={() => {
						dragAngle.current = null;
					}}
					onMouseUp={() => {
						dragAngle.current = null;
					}}
				>
					<Image
						src={radioKnobImg}
						alt='Radio'
						fill
						style={{ objectFit: 'cover', objectPosition: 'bottom' }}
						sizes={`(max-width: 1000px)26vw, 26rem`}
						placeholder='blur'
					/>
					<Image
						className='lights'
						src={radioKnobOnImg}
						alt='Radio'
						fill
						style={{ objectFit: 'cover', objectPosition: 'bottom' }}
						sizes={`(max-width: 1000px)26vw, 26rem`}
						placeholder='blur'
					/>
				</DialContainer>
				<VideoContainer>
					<video id='1120am' loop>
						<source src='/video/transmission-1.mp4' type='video/mp4' />
						<track
							kind='captions'
							srcLang='en'
							label='English'
							src='/video/transmission-1.vtt'
							default
						/>
					</video>
					<video id='1230am' loop>
						<source src='/video/transmission-2.mp4' type='video/mp4' />
						<track
							kind='captions'
							srcLang='en'
							label='English'
							src='/video/transmission-2.vtt'
							default
						/>
					</video>
					<video id='static' loop>
						<source src='/video/radio-static.mp4' type='video/mp4' />
						<track
							kind='captions'
							srcLang='en'
							label='English'
							src='/video/radio-static.vtt'
							default
						/>
					</video>
				</VideoContainer>
			</RadioBody>
		</>
	);
}
