const timelineUtils = require('../timeline-utils');

describe('Timeline Utilities', () => {

    describe('calculateStats', () => {
        test('should correctly calculate total distance', () => {
            const segments = [
                { activity: { distanceMeters: 1000 } },
                { activity: { distanceMeters: 500 } },
                { visit: {} } // Should ignore visits for distance
            ];
            const stats = timelineUtils.calculateStats(segments);
            expect(stats.totalDistanceMeters).toBe(1500);
        });

        test('should count visits correctly', () => {
            const segments = [
                { visit: { topCandidate: { placeId: 'A' } } },
                { visit: { topCandidate: { placeId: 'B' } } },
                { activity: {} }
            ];
            const stats = timelineUtils.calculateStats(segments);
            expect(stats.totalVisits).toBe(2);
            expect(Object.keys(stats.visits).length).toBe(2);
        });

        test('should aggregate transport stats', () => {
            const startTime = new Date('2024-01-01T10:00:00Z');
            const endTime = new Date('2024-01-01T11:00:00Z'); // 1 hour
            const segments = [
                {
                    activity: {
                        distanceMeters: 10000,
                        topCandidate: { type: 'IN_PASSENGER_VEHICLE' }
                    },
                    startTime: startTime.toISOString(),
                    endTime: endTime.toISOString()
                }
            ];
            const stats = timelineUtils.calculateStats(segments);
            expect(stats.transport['IN_PASSENGER_VEHICLE']).toBeDefined();
            expect(stats.transport['IN_PASSENGER_VEHICLE'].count).toBe(1);
            expect(stats.transport['IN_PASSENGER_VEHICLE'].distanceMeters).toBe(10000);
            expect(stats.transport['IN_PASSENGER_VEHICLE'].durationMs).toBe(3600000);
        });

    });

    describe('calculateAdvancedStats', () => {
        test('should calculate eco impact', () => {
            // IN_PASSENGER_VEHICLE = 150g/km
            // 10km = 1500g CO2
            const segments = [
                {
                    activity: {
                        distanceMeters: 10000,
                        topCandidate: { type: 'IN_PASSENGER_VEHICLE' }
                    },
                    startTime: new Date().toISOString(),
                    endTime: new Date().toISOString()
                }
            ];
            const stats = timelineUtils.calculateAdvancedStats(segments);
            expect(stats.eco.totalCo2).toBeCloseTo(1500);
            expect(stats.eco.breakdown['IN_PASSENGER_VEHICLE']).toBeCloseTo(1500);
        });

        test('should track record breakers', () => {
            const segments = [
                {
                    activity: {
                        distanceMeters: 5000,
                        topCandidate: { type: 'WALKING' }
                    },
                    startTime: '2024-01-01T10:00:00Z',
                    endTime: '2024-01-01T11:00:00Z'
                },
                {
                    activity: {
                        distanceMeters: 2000,
                        topCandidate: { type: 'WALKING' }
                    },
                    startTime: '2024-01-02T10:00:00Z',
                    endTime: '2024-01-02T11:00:00Z'
                }
            ];
            const stats = timelineUtils.calculateAdvancedStats(segments);
            expect(stats.records.longestWalk).toBe(5000);
        });
    });

    describe('processTimelineData', () => {
        test('should extract locations and years', () => {
            const data = {
                semanticSegments: [
                    {
                        startTime: '2023-05-10T12:00:00Z',
                        visit: {
                            topCandidate: {
                                placeLocation: {
                                    latLng: '10.5, 20.5',
                                    name: 'Place A'
                                },
                                placeId: 'A'
                            }
                        }
                    },
                    {
                        startTime: '2024-01-01T12:00:00Z',
                        visit: { /* valid visit */ }
                    }
                ]
            };
            // Mock limited data to avoid complex optional chaining errors in test setup if not perfect
            // But let's assume the function handles it. 
            // Actually, let's make sure the second visit is malformed to check robustness? 
            // The code checks: visit.topCandidate.placeLocation.latLng

            const processed = timelineUtils.processTimelineData(data);
            expect(processed.years).toContain(2023);
            expect(processed.years).toContain(2024);
            expect(processed.allLocations.length).toBeGreaterThan(0);
            expect(processed.allLocations[0].lat).toBe(10.5);
        });

        test('should parse iOS format (root array, geo:lat,lng, placeID)', () => {
            const iosData = [
                {
                    startTime: '2026-01-29T08:25:47.861+05:30',
                    endTime: '2026-01-29T09:34:01.271+05:30',
                    visit: {
                        probability: '0.936220',
                        topCandidate: {
                            placeID: 'ChIJK0XLDMkTrjsRrKyP5_f_8fo',
                            placeLocation: 'geo:12.952684,77.693002'
                        }
                    }
                },
                {
                    startTime: '2026-01-29T09:34:01.271+05:30',
                    endTime: '2026-01-29T16:13:21.751+05:30',
                    activity: {
                        distanceMeters: '8454.921875',
                        topCandidate: { type: 'in bus' }
                    }
                }
            ];
            const processed = timelineUtils.processTimelineData(iosData);
            expect(processed.allSegments.length).toBe(2);
            expect(processed.allLocations.length).toBeGreaterThan(0);
            expect(processed.allLocations[0].lat).toBeCloseTo(12.952684);
            expect(processed.allLocations[0].lng).toBeCloseTo(77.693002);
            expect(processed.allLocations[0].placeId).toBe('ChIJK0XLDMkTrjsRrKyP5_f_8fo');
            const stats = timelineUtils.calculateStats(processed.allSegments);
            expect(stats.totalVisits).toBe(1);
            expect(stats.totalDistanceMeters).toBeCloseTo(8454.921875);
            expect(stats.transport['IN_BUS']).toBeDefined();
            expect(stats.transport['IN_BUS'].distanceMeters).toBeCloseTo(8454.921875);
        });

        test('should include all visits when probabilityThreshold is 0 or omitted', () => {
            const data = {
                semanticSegments: [
                    {
                        startTime: '2023-01-01T10:00:00Z',
                        visit: {
                            probability: 0.3,
                            topCandidate: {
                                placeLocation: { latLng: '10, 20' },
                                placeId: 'low'
                            }
                        }
                    },
                    {
                        startTime: '2023-01-02T10:00:00Z',
                        visit: {
                            probability: 0.9,
                            topCandidate: {
                                placeLocation: { latLng: '30, 40' },
                                placeId: 'high'
                            }
                        }
                    }
                ]
            };
            const processed = timelineUtils.processTimelineData(data);
            expect(processed.allSegments.length).toBe(2);
            expect(processed.allLocations.length).toBe(2);
        });

        test('should exclude visits below probabilityThreshold', () => {
            const data = {
                semanticSegments: [
                    {
                        startTime: '2023-01-01T10:00:00Z',
                        visit: {
                            probability: 0.3,
                            topCandidate: {
                                placeLocation: { latLng: '10, 20' },
                                placeId: 'low'
                            }
                        }
                    },
                    {
                        startTime: '2023-01-02T10:00:00Z',
                        visit: {
                            probability: 0.9,
                            topCandidate: {
                                placeLocation: { latLng: '30, 40' },
                                placeId: 'high'
                            }
                        }
                    }
                ]
            };
            const processed = timelineUtils.processTimelineData(data, { probabilityThreshold: 0.5 });
            expect(processed.allSegments.length).toBe(1);
            expect(processed.allLocations.length).toBe(1);
            expect(processed.allLocations[0].lat).toBe(30);
            expect(processed.allLocations[0].lng).toBe(40);
            const stats = timelineUtils.calculateStats(processed.allSegments);
            expect(stats.totalVisits).toBe(1);
        });

        test('should include visits with no probability when threshold is set', () => {
            const data = {
                semanticSegments: [
                    {
                        startTime: '2023-01-01T10:00:00Z',
                        visit: {
                            topCandidate: {
                                placeLocation: { latLng: '10, 20' },
                                placeId: 'no-prob'
                            }
                        }
                    }
                ]
            };
            const processed = timelineUtils.processTimelineData(data, { probabilityThreshold: 0.5 });
            expect(processed.allSegments.length).toBe(1);
            expect(processed.allLocations.length).toBe(1);
        });

        test('visitPassesProbabilityThreshold: respects numeric and string probability', () => {
            const pass = timelineUtils.visitPassesProbabilityThreshold;
            expect(pass({ probability: 0.9 }, 0.5)).toBe(true);
            expect(pass({ probability: 0.3 }, 0.5)).toBe(false);
            expect(pass({ probability: '0.936220' }, 0.5)).toBe(true);
            expect(pass({ probability: '0.2' }, 0.5)).toBe(false);
            expect(pass({}, 0.5)).toBe(true);
            expect(pass({ probability: null }, 0.5)).toBe(true);
            expect(pass(null, 0.5)).toBe(true);
            expect(pass({ probability: 0.5 }, 0)).toBe(true);
        });
    });

    describe('extractTrips', () => {
        test('should detect multi-stop trips away from home with route legs', () => {
            const segments = [
                {
                    startTime: '2023-02-10T08:00:00Z',
                    endTime: '2023-02-12T18:00:00Z',
                    visit: {
                        topCandidate: {
                            placeId: 'home-nyc',
                            semanticType: 'INFERRED_HOME',
                            placeLocation: { latLng: '40.7128°, -74.0060°', name: 'New York' }
                        }
                    }
                },
                {
                    startTime: '2023-03-14T11:00:00Z',
                    endTime: '2023-03-14T18:45:00Z',
                    activity: {
                        start: { latLng: '40.6413°, -73.7781°' },
                        end: { latLng: '51.4700°, -0.4543°' },
                        distanceMeters: 5540000,
                        topCandidate: { type: 'FLYING' }
                    }
                },
                {
                    startTime: '2023-03-14T20:00:00Z',
                    endTime: '2023-03-18T11:00:00Z',
                    visit: {
                        topCandidate: {
                            placeId: 'london',
                            placeLocation: { latLng: '51.5074°, -0.1278°', name: 'London' }
                        }
                    }
                },
                {
                    startTime: '2023-03-18T12:00:00Z',
                    endTime: '2023-03-18T14:30:00Z',
                    activity: {
                        start: { latLng: '51.5319°, -0.1263°' },
                        end: { latLng: '48.8809°, 2.3553°' },
                        distanceMeters: 456000,
                        topCandidate: { type: 'IN_TRAIN' }
                    }
                },
                {
                    startTime: '2023-03-18T15:00:00Z',
                    endTime: '2023-03-22T10:00:00Z',
                    visit: {
                        topCandidate: {
                            placeId: 'paris',
                            placeLocation: { latLng: '48.8566°, 2.3522°', name: 'Paris' }
                        }
                    }
                },
                {
                    startTime: '2023-03-23T10:00:00Z',
                    endTime: '2023-03-25T10:00:00Z',
                    visit: {
                        topCandidate: {
                            placeId: 'home-nyc',
                            semanticType: 'INFERRED_HOME',
                            placeLocation: { latLng: '40.7128°, -74.0060°', name: 'New York' }
                        }
                    }
                }
            ];

            const trips = timelineUtils.extractTrips(segments);
            expect(trips.length).toBe(1);
            expect(trips[0].year).toBe(2023);
            expect(trips[0].title).toBe('New York → London → Paris');
            expect(trips[0].places.length).toBe(2);
            expect(trips[0].routeLegs.length).toBe(2);
            expect(trips[0].routeLegs[0].isFlight).toBe(true);
            expect(trips[0].routeLegs[0].emoji).toBe('✈️');
            expect(trips[0].routeLegs[1].mode).toBe('IN_TRAIN');
            expect(trips[0].routeLegs[1].emoji).toBe('🚆');
            expect(trips[0].totalDistanceKm).toBe(5996);
        });

        test('should format domestic same-country trips as Origin City, State → Destination City, State instead of country', () => {
            const indiaSegments = [
                {
                    startTime: '2024-08-01T08:00:00Z',
                    endTime: '2024-08-09T20:00:00Z',
                    visit: {
                        topCandidate: {
                            placeId: 'home-blr',
                            semanticType: 'INFERRED_HOME',
                            placeLocation: { latLng: '12.9716°, 77.5946°' }
                        }
                    }
                },
                {
                    startTime: '2024-08-10T07:00:00Z',
                    endTime: '2024-08-10T10:30:00Z',
                    activity: {
                        start: { latLng: '12.9716°, 77.5946°' },
                        end: { latLng: '12.2958°, 76.6394°' },
                        distanceMeters: 145000,
                        topCandidate: { type: 'IN_PASSENGER_VEHICLE' }
                    }
                },
                {
                    startTime: '2024-08-10T11:00:00Z',
                    endTime: '2024-08-12T16:00:00Z',
                    visit: {
                        topCandidate: {
                            placeId: 'mysuru-palace',
                            placeLocation: { latLng: '12.2958°, 76.6394°' }
                        }
                    }
                },
                {
                    startTime: '2024-08-13T10:00:00Z',
                    endTime: '2024-08-15T10:00:00Z',
                    visit: {
                        topCandidate: {
                            placeId: 'home-blr',
                            semanticType: 'INFERRED_HOME',
                            placeLocation: { latLng: '12.9716°, 77.5946°' }
                        }
                    }
                }
            ];

            const trips = timelineUtils.extractTrips(indiaSegments);
            expect(trips.length).toBe(1);
            expect(trips[0].isSameCountry).toBe(true);
            expect(trips[0].title).toBe('Bengaluru, Karnataka → Mysuru, Karnataka');
            expect(trips[0].routeLegs[0].emoji).toBe('🚗');
        });

        test('should extract explicit timelineMemory.trip with timelinePath trail', () => {
            const segments = [
                {
                    startTime: '2024-06-01T08:00:00Z',
                    endTime: '2024-06-05T18:00:00Z',
                    timelineMemory: {
                        trip: { distanceFromOriginKms: 420 }
                    }
                },
                {
                    startTime: '2024-06-01T08:00:00Z',
                    endTime: '2024-06-01T11:00:00Z',
                    timelinePath: [
                        { point: '35.6762°, 139.6503°', durationMinutesOffsetFromStartTime: '0' },
                        { point: '35.3000°, 138.0000°', durationMinutesOffsetFromStartTime: '60' },
                        { point: '35.0116°, 135.7681°', durationMinutesOffsetFromStartTime: '120' }
                    ]
                },
                {
                    startTime: '2024-06-01T12:00:00Z',
                    endTime: '2024-06-05T10:00:00Z',
                    visit: {
                        topCandidate: {
                            placeId: 'kyoto',
                            placeLocation: { latLng: '35.0116°, 135.7681°', name: 'Kyoto' }
                        }
                    }
                }
            ];

            const trips = timelineUtils.extractTrips(segments);
            expect(trips.length).toBe(1);
            expect(trips[0].source).toBe('memory');
            expect(trips[0].isSameCountry).toBe(true);
            expect(trips[0].title).toBe('Tokyo → Kyoto');
            expect(trips[0].routeLegs.length).toBeGreaterThan(0);
            expect(trips[0].routeLegs[0].points.length).toBeGreaterThanOrEqual(2);
        });

        test('should normalize classic Google Takeout timelineObjects', () => {
            const takeout = {
                timelineObjects: [
                    {
                        placeVisit: {
                            location: { latitudeE7: 488566000, longitudeE7: 23522000, name: 'Paris', placeId: 'p1' },
                            duration: { startTimestamp: '2022-07-01T10:00:00Z', endTimestamp: '2022-07-04T10:00:00Z' }
                        }
                    },
                    {
                        activitySegment: {
                            startLocation: { latitudeE7: 488566000, longitudeE7: 23522000 },
                            endLocation: { latitudeE7: 457640000, longitudeE7: 48357000 },
                            distance: 465000,
                            activityType: 'IN_TRAIN',
                            duration: { startTimestamp: '2022-07-04T10:30:00Z', endTimestamp: '2022-07-04T12:30:00Z' }
                        }
                    }
                ]
            };
            const segments = timelineUtils.getSegmentsFromData(takeout);
            expect(segments.length).toBe(2);
            expect(segments[0].visit.topCandidate.placeLocation.name).toBe('Paris');
            expect(segments[1].activity.distanceMeters).toBe(465000);
        });
    });

    describe('extractCountriesAndStates', () => {
        test('should group visited countries and expand states per country from addresses and coordinates', () => {
            const segments = [
                {
                    startTime: '2024-03-01T10:00:00Z',
                    country: 'India',
                    visit: {
                        topCandidate: {
                            name: 'Bengaluru Tech Park',
                            address: 'Bengaluru, Karnataka 560001, India',
                            placeLocation: { lat: 12.9716, lng: 77.5946 }
                        }
                    }
                },
                {
                    startTime: '2024-04-12T10:00:00Z',
                    country: 'India',
                    visit: {
                        topCandidate: {
                            name: 'Marine Drive',
                            address: 'Mumbai, MH, India',
                            placeLocation: { lat: 19.076, lng: 72.8777 }
                        }
                    }
                },
                {
                    startTime: '2025-02-10T10:00:00Z',
                    country: 'USA',
                    visit: {
                        topCandidate: {
                            name: 'Ferry Building',
                            address: 'San Francisco, CA 94111, USA',
                            placeLocation: { lat: 37.7749, lng: -122.4194 }
                        }
                    }
                },
                {
                    startTime: '2025-05-01T10:00:00Z',
                    country: 'Japan',
                    visit: {
                        topCandidate: {
                            name: 'Shibuya',
                            placeLocation: { lat: 35.6762, lng: 139.6503 }
                        }
                    }
                }
            ];

            const result = timelineUtils.extractCountriesAndStates(segments);
            expect(result.totalCountries).toBe(3);
            expect(result.totalStates).toBe(4);
            const india = result.countries.find((c) => c.name === 'India');
            expect(india).toBeDefined();
            expect(india.states.map((s) => s.name)).toEqual(expect.arrayContaining(['Karnataka', 'Maharashtra']));
            const us = result.countries.find((c) => c.name === 'United States');
            expect(us).toBeDefined();
            expect(us.states[0].name).toBe('California');
        });

        test('should parse Android degree strings and iOS geo strings in extractCountriesAndStates', () => {
            const segments = [
                {
                    startTime: '2025-04-01T10:00:00Z',
                    visit: {
                        topCandidate: {
                            placeLocation: { latLng: '35.6762°, 139.6503°', name: 'Tokyo' }
                        }
                    }
                },
                {
                    startTime: '2025-05-01T10:00:00Z',
                    visit: {
                        topCandidate: {
                            placeLocation: { latLng: 'geo:12.9716,77.5946', name: 'Bengaluru' }
                        }
                    }
                }
            ];
            const result = timelineUtils.extractCountriesAndStates(segments);
            expect(result.totalCountries).toBe(2);
            expect(result.countries.map((c) => c.name)).toEqual(expect.arrayContaining(['Japan', 'India']));
        });
    });

});
